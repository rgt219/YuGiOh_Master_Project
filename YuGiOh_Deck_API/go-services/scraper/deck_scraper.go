package scraper

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"sort"
	"strings"
	"sync"
	"time"

	"erregeteygo/worker/models"
)

// Tournament decks come from Yu-Gi-Oh! Meta (yugiohmeta.com). The website credits and links to them.
//
// This is a guest on someone else's server, so it stays light on purpose:
//   - it says who it is, instead of pretending to be a browser
//   - it only asks for recent decks, with a pause between requests (about 10 requests per run)
//   - it runs at most once every 12 hours, however often the Deck API restarts and asks
//   - if they refuse (401, 403 or 429), it leaves them alone for a day. Do not work around a refusal.
const (
	deckUserAgent     = "ErreGeTeYGO/1.0 (+https://erregeteygo.com)"
	decksPerPage      = 200
	cardsPerPage      = 5000 // the most their API returns at once
	maxPages          = 20   // safety stop, far above what a normal run needs
	recentWindow      = 21 * 24 * time.Hour
	reuseResultFor    = 12 * time.Hour
	waitAfterRefusal  = 24 * time.Hour
	smallestMainDeck  = 40
	maxNamesPerLookup = 50
)

// Older decks came from YGOPRODeck, up to this moment. Starting here avoids showing the same deck twice.
var firstDeckDate = time.Date(2026, 12, 29, 4, 35, 0, 0, time.UTC)

// deckSource holds what the tests need to replace.
type deckSource struct {
	client      *http.Client
	metaURL     string
	cardInfoURL string
	pause       time.Duration
	now         func() time.Time

	mu           sync.Mutex
	lastDecks    []models.MetaDeck
	lastRun      time.Time
	refusedUntil time.Time
}

var metaDeckSource = &deckSource{
	client:      &http.Client{Timeout: 30 * time.Second},
	metaURL:     "https://www.yugiohmeta.com/api/v1",
	cardInfoURL: "https://db.ygoprodeck.com/api/v7/cardinfo.php",
	pause:       2 * time.Second,
	now:         time.Now,
}

// refusedError means the site answered, but does not want this request.
type refusedError struct{ status int }

func (e refusedError) Error() string {
	return fmt.Sprintf("Yu-Gi-Oh! Meta refused the request (HTTP %d)", e.status)
}

type ygmCard struct {
	Amount int `json:"amount"`
	Card   struct {
		ID   string `json:"_id"`
		Name string `json:"name"`
	} `json:"card"`
}

// ygmPlayer is a plain name for most decks, but an account ({"username": "..."}) for players who have one.
type ygmPlayer string

func (p *ygmPlayer) UnmarshalJSON(data []byte) error {
	var name string
	if json.Unmarshal(data, &name) == nil {
		*p = ygmPlayer(name)
		return nil
	}
	var account struct {
		Username string `json:"username"`
	}
	if err := json.Unmarshal(data, &account); err != nil {
		return err
	}
	*p = ygmPlayer(account.Username)
	return nil
}

type ygmDeck struct {
	ID       string    `json:"_id"`
	Author   ygmPlayer `json:"author"`
	Uploaded time.Time `json:"uploaded"`
	DeckType struct {
		Name string `json:"name"`
	} `json:"deckType"`
	Event struct {
		Name   string `json:"name"`
		Format string `json:"format"`
	} `json:"event"`
	Placement  float64   `json:"tournamentPlacement"`
	Incomplete bool      `json:"incomplete"`
	Main       []ygmCard `json:"main"`
	Extra      []ygmCard `json:"extra"`
	Side       []ygmCard `json:"side"`
}

// ScrapeMetaDecks returns recent TCG, OCG and Genesys tournament decks. targetURL is not used.
func ScrapeMetaDecks(ctx context.Context, targetURL string) ([]models.MetaDeck, error) {
	return metaDeckSource.recentDecks(ctx)
}

func (s *deckSource) recentDecks(ctx context.Context) ([]models.MetaDeck, error) {
	s.mu.Lock() // a second caller waits for the first one's result
	defer s.mu.Unlock()

	now := s.now()
	if now.Before(s.refusedUntil) {
		return nil, fmt.Errorf("Yu-Gi-Oh! Meta refused an earlier request; not asking again before %s", s.refusedUntil.UTC().Format(time.RFC3339))
	}
	if !s.lastRun.IsZero() && now.Sub(s.lastRun) < reuseResultFor {
		fmt.Printf("[Meta decks] Reusing the %d decks from %s\n", len(s.lastDecks), s.lastRun.UTC().Format(time.RFC3339))
		return s.lastDecks, nil
	}

	decks, err := s.download(ctx, now)
	if err != nil {
		if refused, ok := err.(refusedError); ok {
			s.refusedUntil = now.Add(waitAfterRefusal)
			fmt.Printf("[Meta decks] %v. Leaving them alone until %s\n", refused, s.refusedUntil.UTC().Format(time.RFC3339))
		}
		return nil, err
	}
	s.lastDecks, s.lastRun = decks, now
	return decks, nil
}

func (s *deckSource) download(ctx context.Context, now time.Time) ([]models.MetaDeck, error) {
	since := now.Add(-recentWindow)
	if since.Before(firstDeckDate) {
		since = firstDeckDate
	}

	found, err := s.fetchDecks(ctx, since)
	if err != nil {
		return nil, err
	}
	if len(found) == 0 {
		return []models.MetaDeck{}, nil
	}

	cardIDs, err := s.fetchCardIDs(ctx)
	if err != nil {
		return nil, err
	}
	s.addMissingCardIDs(ctx, found, cardIDs)

	decks := make([]models.MetaDeck, 0, len(found))
	for _, deck := range found {
		if metaDeck, ok := toMetaDeck(deck, cardIDs); ok {
			decks = append(decks, metaDeck)
		}
	}
	fmt.Printf("[Meta decks] %d decks uploaded since %s, %d usable\n", len(found), since.Format("2006-01-02"), len(decks))
	return decks, nil
}

func (s *deckSource) fetchDecks(ctx context.Context, since time.Time) ([]ygmDeck, error) {
	var decks []ygmDeck
	for page := 0; page < maxPages; page++ {
		query := url.Values{}
		query.Set("uploaded[$gte]", since.UTC().Format(time.RFC3339))
		query.Set("sort[_id]", "1")
		query.Set("limit", fmt.Sprint(decksPerPage))
		query.Set("skip", fmt.Sprint(page*decksPerPage))

		var batch []json.RawMessage
		if err := s.getMeta(ctx, "/top-decks", query, &batch); err != nil {
			return nil, err
		}
		for _, raw := range batch {
			var deck ygmDeck
			// One odd deck should not lose all the others.
			if err := json.Unmarshal(raw, &deck); err != nil {
				fmt.Printf("[Meta decks] Skipped a deck that could not be read: %v\n", err)
				continue
			}
			decks = append(decks, deck)
		}
		if len(batch) < decksPerPage {
			return decks, nil
		}
	}
	return decks, nil
}

// fetchCardIDs maps Yu-Gi-Oh! Meta's own card id to the card's passcode, which is the ID this site uses.
func (s *deckSource) fetchCardIDs(ctx context.Context) (map[string]string, error) {
	ids := make(map[string]string)
	for page := 0; page < maxPages; page++ {
		query := url.Values{}
		query.Set("fields[konamiID]", "1")
		query.Set("sort[_id]", "1")
		query.Set("limit", fmt.Sprint(cardsPerPage))
		query.Set("skip", fmt.Sprint(page*cardsPerPage))

		var batch []struct {
			ID       string     `json:"_id"`
			KonamiID flexString `json:"konamiID"`
		}
		if err := s.getMeta(ctx, "/cards", query, &batch); err != nil {
			return nil, err
		}
		for _, card := range batch {
			// Theirs can start with a zero ("04575541"); this site's never do.
			if id := strings.TrimLeft(string(card.KonamiID), "0"); id != "" {
				ids[card.ID] = id
			}
		}
		if len(batch) < cardsPerPage {
			break
		}
	}
	if len(ids) == 0 {
		return nil, fmt.Errorf("Yu-Gi-Oh! Meta sent no card IDs")
	}
	return ids, nil
}

// addMissingCardIDs looks up brand-new cards by name in YGOPRODeck's public card API. If that fails, the decks
// are still used: a card without an ID is shown as a card back.
func (s *deckSource) addMissingCardIDs(ctx context.Context, decks []ygmDeck, cardIDs map[string]string) {
	missing := make(map[string]string) // name -> Yu-Gi-Oh! Meta id
	for _, deck := range decks {
		for _, section := range [][]ygmCard{deck.Main, deck.Extra, deck.Side} {
			for _, entry := range section {
				if cardIDs[entry.Card.ID] == "" && entry.Card.Name != "" {
					missing[entry.Card.Name] = entry.Card.ID
				}
			}
		}
	}
	if len(missing) == 0 {
		return
	}
	names := make([]string, 0, len(missing))
	for name := range missing {
		names = append(names, name)
	}
	sort.Strings(names)
	if len(names) > maxNamesPerLookup {
		names = names[:maxNamesPerLookup]
	}

	var result struct {
		Data []struct {
			ID   int    `json:"id"`
			Name string `json:"name"`
		} `json:"data"`
	}
	status, err := s.get(ctx, s.cardInfoURL+"?name="+url.QueryEscape(strings.Join(names, "|")), &result)
	if err != nil || status != http.StatusOK {
		fmt.Printf("[Meta decks] Could not look up %d new cards (HTTP %d, %v)\n", len(names), status, err)
		return
	}
	for _, card := range result.Data {
		if id, ok := missing[card.Name]; ok && card.ID > 0 {
			cardIDs[id] = fmt.Sprint(card.ID)
		}
	}
}

func (s *deckSource) getMeta(ctx context.Context, path string, query url.Values, into any) error {
	status, err := s.get(ctx, s.metaURL+path+"?"+query.Encode(), into)
	switch {
	case status == http.StatusUnauthorized, status == http.StatusForbidden, status == http.StatusTooManyRequests:
		return refusedError{status}
	case err != nil:
		return fmt.Errorf("Yu-Gi-Oh! Meta %s: %w", path, err)
	case status != http.StatusOK:
		return fmt.Errorf("Yu-Gi-Oh! Meta %s answered HTTP %d", path, status)
	}
	select { // pause before whatever comes next
	case <-ctx.Done():
		return ctx.Err()
	case <-time.After(s.pause):
		return nil
	}
}

// get reads JSON into `into` when the answer is 200, and returns the HTTP status.
func (s *deckSource) get(ctx context.Context, address string, into any) (int, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, address, nil)
	if err != nil {
		return 0, err
	}
	req.Header.Set("User-Agent", deckUserAgent)
	req.Header.Set("Accept", "application/json")

	resp, err := s.client.Do(req)
	if err != nil {
		return 0, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return resp.StatusCode, nil
	}
	return resp.StatusCode, json.NewDecoder(resp.Body).Decode(into)
}

// toMetaDeck turns one of their decks into this site's MetaDeck. It returns false for decks that cannot be shown.
func toMetaDeck(deck ygmDeck, cardIDs map[string]string) (models.MetaDeck, bool) {
	formats := map[string]string{"TCG": "TCG", "OCG": "OCG", "GENESYS": "GENESYS"}
	format, known := formats[strings.ToUpper(strings.TrimSpace(deck.Event.Format))]

	main := expandCards(deck.Main, cardIDs)
	if deck.ID == "" || !known || deck.Incomplete || len(main) < smallestMainDeck {
		return models.MetaDeck{}, false
	}

	archetype := strings.TrimSpace(deck.DeckType.Name)
	if archetype == "" {
		archetype = format + " Meta Deck"
	}
	pilot := strings.TrimSpace(string(deck.Author))
	if pilot == "" {
		pilot = "Unknown Pilot"
	}

	return models.MetaDeck{
		ID:                       deck.ID,
		Archetype:                archetype,
		Format:                   format,
		Tier:                     "Tier 1",
		RepresentationPercentage: 15.0,
		Pilot:                    pilot,
		Placement:                placementText(deck.Placement, strings.TrimSpace(deck.Event.Name)),
		LastUpdated:              deck.Uploaded,
		SampleDeck: models.DeckList{
			Title:     archetype,
			MainDeck:  main,
			ExtraDeck: expandCards(deck.Extra, cardIDs),
			SideDeck:  expandCards(deck.Side, cardIDs),
		},
	}, true
}

// expandCards repeats each card's ID once per copy. A card without an ID stays as "", so the deck keeps its size.
func expandCards(cards []ygmCard, cardIDs map[string]string) []string {
	ids := []string{}
	for _, entry := range cards {
		for copies := 0; copies < entry.Amount; copies++ {
			ids = append(ids, cardIDs[entry.Card.ID])
		}
	}
	return ids
}

// placementText writes "1st Place at YCS Santiago 2026". They store a shared 3rd/4th place as 3.5.
func placementText(placement float64, event string) string {
	var text string
	switch {
	case placement <= 0:
		text = "Tournament deck"
	case placement == 1:
		text = "1st Place"
	case placement == 2:
		text = "2nd Place"
	case placement <= 4:
		text = "Top 4"
	default:
		text = fmt.Sprintf("Top %d", int(placement))
	}
	if event == "" {
		return text
	}
	return text + " at " + event
}

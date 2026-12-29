package scraper

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

// A small copy of Yu-Gi-Oh! Meta: /top-decks, /cards and (for new cards) YGOPRODeck's cardinfo.
type fakeSite struct {
	decks    []string
	status   int
	requests []*http.Request
}

func (f *fakeSite) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	f.requests = append(f.requests, r)
	if f.status != 0 {
		w.WriteHeader(f.status)
		return
	}
	switch r.URL.Path {
	case "/top-decks":
		var skip int
		fmt.Sscan(r.URL.Query().Get("skip"), &skip)
		end := min(skip+decksPerPage, len(f.decks))
		fmt.Fprintf(w, "[%s]", strings.Join(f.decks[min(skip, end):end], ","))
	case "/cards":
		fmt.Fprint(w, `[{"_id":"a","konamiID":"14558127"},{"_id":"b","konamiID":"04575541"},{"_id":"new"}]`)
	case "/cardinfo":
		fmt.Fprint(w, `{"data":[{"id":30656940,"name":"Marincess Azuri"}]}`)
	}
}

func deckJSON(id, format string, placement float64) string {
	return fmt.Sprintf(`{"_id":%q,"author":"Julian D'Angelo","uploaded":"2026-12-20T11:37:04.412Z","deckType":{"name":"Elfnote"},
		"event":{"name":"YCS Santiago 2026","format":%q},"tournamentPlacement":%v,"incomplete":false,
		"main":[{"amount":3,"card":{"_id":"a","name":"Ash Blossom & Joyous Spring"}},{"amount":37,"card":{"_id":"b","name":"Here There Be Dragons"}}],
		"extra":[{"amount":1,"card":{"_id":"new","name":"Marincess Azuri"}},{"amount":1,"card":{"_id":"nobody-knows","name":"Mystery"}}]}`, id, format, placement)
}

func newSource(t *testing.T, site *fakeSite) (*deckSource, *time.Time) {
	t.Helper()
	server := httptest.NewServer(site)
	t.Cleanup(server.Close)
	now := time.Date(2026, 12, 29, 12, 0, 0, 0, time.UTC)
	return &deckSource{client: server.Client(), metaURL: server.URL, cardInfoURL: server.URL + "/cardinfo", now: func() time.Time { return now }}, &now
}

func TestDecksBecomeMetaDecks(t *testing.T) {
	site := &fakeSite{decks: []string{deckJSON("d1", "Genesys", 3.5)}}
	source, _ := newSource(t, site)
	decks, err := source.recentDecks(context.Background())
	if err != nil || len(decks) != 1 {
		t.Fatalf("got %d decks, err %v", len(decks), err)
	}
	d := decks[0]
	if d.ID != "d1" || d.Format != "GENESYS" || d.Archetype != "Elfnote" || d.Pilot != "Julian D'Angelo" || d.Placement != "Top 4 at YCS Santiago 2026" {
		t.Errorf("wrong details: %+v", d)
	}
	if len(d.SampleDeck.MainDeck) != 40 || d.SampleDeck.MainDeck[2] != "14558127" || d.SampleDeck.MainDeck[3] != "4575541" {
		t.Errorf("wrong main deck: %v", d.SampleDeck.MainDeck)
	}
	if got := d.SampleDeck.ExtraDeck; len(got) != 2 || got[0] != "30656940" || got[1] != "" {
		t.Errorf("new card should be looked up and an unknown one kept blank, got %q", got)
	}
	if !d.LastUpdated.Equal(time.Date(2026, 12, 20, 11, 37, 4, 412e6, time.UTC)) {
		t.Errorf("LastUpdated should be the upload time, got %v", d.LastUpdated)
	}
	out, _ := json.Marshal(d)
	if !strings.Contains(string(out), `"sideDeck":[]`) {
		t.Error("an empty side deck should be [] and not null")
	}
}

func TestPlayerCanBeAnAccount(t *testing.T) {
	site := &fakeSite{decks: []string{strings.Replace(deckJSON("d1", "TCG", 1), `"Julian D'Angelo"`, `{"_id":"x","username":"Mistilteinn"}`, 1)}}
	source, _ := newSource(t, site)
	decks, err := source.recentDecks(context.Background())
	if err != nil || len(decks) != 1 || decks[0].Pilot != "Mistilteinn" {
		t.Fatalf("got %+v, err %v", decks, err)
	}
}

func TestReadsEveryPageAndSaysWhoItIs(t *testing.T) {
	site := &fakeSite{}
	for i := range decksPerPage + 5 {
		site.decks = append(site.decks, deckJSON(fmt.Sprint("d", i), "TCG", 8))
	}
	source, _ := newSource(t, site)
	decks, err := source.recentDecks(context.Background())
	if err != nil || len(decks) != decksPerPage+5 {
		t.Fatalf("got %d decks, err %v", len(decks), err)
	}
	if got := site.requests[0].URL.Query().Get("uploaded[$gte]"); got != "2026-12-29T04:35:00Z" {
		t.Errorf("should not ask for decks from before the switch, asked since %q", got)
	}
	for _, r := range site.requests {
		if r.UserAgent() != deckUserAgent {
			t.Errorf("wrong User-Agent %q", r.UserAgent())
		}
	}
}

func TestSkipsDecksItCannotShow(t *testing.T) {
	site := &fakeSite{decks: []string{
		deckJSON("ok", "OCG", 1),
		deckJSON("other-format", "Edison", 1),
		strings.Replace(deckJSON("incomplete", "TCG", 1), `"incomplete":false`, `"incomplete":true`, 1),
		strings.Replace(deckJSON("too-small", "TCG", 1), `"amount":37`, `"amount":2`, 1),
		`{"_id":"odd","main":"not a list"}`,
	}}
	source, _ := newSource(t, site)
	decks, err := source.recentDecks(context.Background())
	if err != nil || len(decks) != 1 || decks[0].ID != "ok" {
		t.Fatalf("only the first deck should be used, got %+v, err %v", decks, err)
	}
}

func TestReusesItsResultForHalfADay(t *testing.T) {
	site := &fakeSite{decks: []string{deckJSON("d1", "TCG", 1)}}
	source, now := newSource(t, site)
	source.recentDecks(context.Background())
	first := len(site.requests)
	*now = now.Add(11 * time.Hour)
	if decks, err := source.recentDecks(context.Background()); err != nil || len(decks) != 1 || len(site.requests) != first {
		t.Errorf("should reuse the result: %d decks, err %v, %d new requests", len(decks), err, len(site.requests)-first)
	}
	*now = now.Add(2 * time.Hour)
	source.recentDecks(context.Background())
	if len(site.requests) == first {
		t.Error("should ask again after 12 hours")
	}
}

func TestLeavesThemAloneAfterARefusal(t *testing.T) {
	for _, status := range []int{401, 403, 429} {
		site := &fakeSite{status: status}
		source, now := newSource(t, site)
		for range 5 { // the Deck API retries five times
			if _, err := source.recentDecks(context.Background()); err == nil {
				t.Fatalf("HTTP %d should be an error", status)
			}
		}
		if len(site.requests) != 1 {
			t.Errorf("HTTP %d: sent %d requests, want 1", status, len(site.requests))
		}
		*now = now.Add(25 * time.Hour)
		source.recentDecks(context.Background())
		if len(site.requests) != 2 {
			t.Errorf("HTTP %d: should try once more after a day", status)
		}
	}
}

func TestAServerErrorIsNotSaved(t *testing.T) {
	site := &fakeSite{status: 500}
	source, _ := newSource(t, site)
	if _, err := source.recentDecks(context.Background()); err == nil {
		t.Fatal("HTTP 500 should be an error")
	}
	site.status, site.decks = 0, []string{deckJSON("d1", "TCG", 1)}
	if decks, err := source.recentDecks(context.Background()); err != nil || len(decks) != 1 {
		t.Errorf("should work on the next try, got %d decks, err %v", len(decks), err)
	}
}

func TestPlacementText(t *testing.T) {
	for placement, want := range map[float64]string{0: "Tournament deck", 1: "1st Place", 2: "2nd Place", 3.5: "Top 4", 8: "Top 8", 64: "Top 64"} {
		if got := placementText(placement, ""); got != want {
			t.Errorf("placementText(%v) = %q, want %q", placement, got, want)
		}
	}
}

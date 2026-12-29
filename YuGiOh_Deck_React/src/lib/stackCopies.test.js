import { expect, it } from 'vitest';
import { stackCopies } from './stackCopies';

it('stacks copies and keeps the order', () => {
    expect(stackCopies(['14', 7, '14', '14', 7, '9'])).toEqual([{ cardId: '14', copies: 3 }, { cardId: 7, copies: 2 }, { cardId: '9', copies: 1 }]);
});

it('keeps cards it cannot read apart, because they may be different cards', () => {
    expect(stackCopies(['unknown', 'unknown'])).toHaveLength(2);
    expect(stackCopies()).toEqual([]);
});

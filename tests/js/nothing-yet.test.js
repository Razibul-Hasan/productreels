import { nothingYet } from '../../admin/src/screens/stats/nothing-yet';

const zero = { views: 0, clicks: 0, orders: 0 };
const today = new Date( '2026-12-12T12:00:00' );

describe( 'nothingYet', () => {
	it( 'is true for all time with no activity', () => {
		expect( nothingYet( 'all', zero, '2025-01-01 10:00:00', today ) ).toBe(
			true
		);
	} );

	it( 'is true for a range that covers the whole life of the widget', () => {
		expect( nothingYet( '30', zero, '2026-12-01 10:00:00', today ) ).toBe(
			true
		);
	} );

	it( 'is false for an older widget that only had a quiet month', () => {
		expect( nothingYet( '30', zero, '2026-01-01 10:00:00', today ) ).toBe(
			false
		);
	} );

	it( 'is false once anything was counted', () => {
		expect(
			nothingYet(
				'30',
				{ views: 3, clicks: 0, orders: 0 },
				'2026-12-01 10:00:00',
				today
			)
		).toBe( false );
	} );
} );

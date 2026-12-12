import { autoDismisses } from '../../admin/src/components/pr/toast-rules';

describe( 'autoDismisses', () => {
	it( 'lets a confirmation go by itself', () => {
		expect( autoDismisses( 'success' ) ).toBe( true );
	} );

	it( 'keeps an error until it is dismissed', () => {
		expect( autoDismisses( 'error' ) ).toBe( false );
	} );

	it( 'keeps a loading toast until it is resolved', () => {
		expect( autoDismisses( 'loading' ) ).toBe( false );
	} );
} );

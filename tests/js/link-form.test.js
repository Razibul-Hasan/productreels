import { validateLink } from '../../admin/src/components/pr/link-draft';

describe( 'validateLink', () => {
	it( 'saves a button without a campaign', () => {
		expect(
			validateLink( {
				buttonText: 'Shop now',
				buttonUrl: 'https://example.test/sale',
				campaignName: '',
				openInNewTab: true,
				customClass: '',
			} )
		).toEqual( {} );
	} );

	it( 'still needs the button text', () => {
		expect(
			validateLink( {
				buttonText: '',
				buttonUrl: 'https://example.test/sale',
				campaignName: '',
				openInNewTab: true,
				customClass: '',
			} )
		).toHaveProperty( 'buttonText' );
	} );
} );

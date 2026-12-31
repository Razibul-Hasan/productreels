/**
 * A sortable table, drawn with WordPress's data table.
 *
 * That package is as large as the rest of the admin together, so it is a file
 * of its own and loads the first time a table shows. The widget editor and
 * the settings never ask for it.
 */

import { Suspense, lazy } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Say, Waiting } from './kit';
import { Pad } from './wp';

const Broken = () => (
	<Say intent="error">
		{ __( 'Couldn’t load the table. Reload the page.', 'productreels' ) }
	</Say>
);

const TableView = lazy( () =>
	import( /* webpackChunkName: "productreels-table" */ './table-view' ).catch(
		() => ( { default: Broken } )
	)
);

/**
 * The table.
 *
 * @param {Object} props        Props, passed on to the data table.
 * @param {Array}  props.rows   What is in it.
 * @param {Object} props.view   Its columns and order.
 * @param {Array}  props.fields What each column shows.
 * @return {Object} The table.
 */
export const DataTable = ( props ) => {
	const n = Math.min( 6, Math.max( 1, props.rows.length ) );

	return (
		<Suspense
			fallback={
				<Pad size="small">
					<Waiting
						columns={ 1 }
						rows={ `repeat(${ n }, 48px)` }
						n={ n }
					/>
				</Pad>
			}
		>
			<TableView { ...props } />
		</Suspense>
	);
};

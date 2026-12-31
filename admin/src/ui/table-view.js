/**
 * WordPress's data table. See table.js, which loads this file.
 */

import { DataViews, filterSortAndPaginate } from '@wordpress/dataviews';

const TableView = ( { rows, view, fields, ...rest } ) => {
	const { data, paginationInfo } = filterSortAndPaginate(
		rows,
		view,
		fields
	);

	return (
		<DataViews
			data={ data }
			fields={ fields }
			view={ view }
			paginationInfo={ paginationInfo }
			defaultLayouts={ { table: true } }
			{ ...rest }
		>
			<DataViews.Layout />
		</DataViews>
	);
};

export default TableView;

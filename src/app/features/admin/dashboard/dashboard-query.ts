/** Dashboard filter state shared by the filter bar, KPI tiles and every chart panel. */
export interface DashboardFilters {
  readonly stateId: string;
  readonly districtId: string;
  readonly blockId: string;
  readonly fromDate: string;
  readonly toDate: string;
}

import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  filters: {
    dateRange: null,
    district: null,
    taluka: null,
    status: null,
  },
  stats: null,
  loading: false,
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters: (state) => {
      state.filters = initialState.filters;
    },
    setStats: (state, action) => {
      state.stats = action.payload;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
  },
});

export const { setFilters, resetFilters, setStats, setLoading } = dashboardSlice.actions;
export default dashboardSlice.reducer;

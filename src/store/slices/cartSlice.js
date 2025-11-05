import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  items: [],
  selectedType: null,
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart: (state, action) => {
      const { id, type, data } = action.payload;
      const exists = state.items.find(item => item.id === id && item.type === type);
      
      if (!exists) {
        state.items.push({ id, type, data });
        if (!state.selectedType) {
          state.selectedType = type;
        }
      }
    },
    removeFromCart: (state, action) => {
      const { id, type } = action.payload;
      state.items = state.items.filter(item => !(item.id === id && item.type === type));
      
      if (state.items.length === 0) {
        state.selectedType = null;
      }
    },
    clearCart: (state) => {
      state.items = [];
      state.selectedType = null;
    },
    setSelectedType: (state, action) => {
      state.selectedType = action.payload;
    },
  },
});

export const { addToCart, removeFromCart, clearCart, setSelectedType } = cartSlice.actions;
export default cartSlice.reducer;

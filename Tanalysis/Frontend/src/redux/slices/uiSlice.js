import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  modals: {
    tradeForm: false,
    importModal: false,
    goalModal: false,
    ruleModal: false
  },
  notifications: [],
  currentAccountId: null
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    openModal: (state, action) => {
      state.modals[action.payload] = true;
    },
    closeModal: (state, action) => {
      state.modals[action.payload] = false;
    },
    addNotification: (state, action) => {
      const notification = {
        id: Date.now(),
        ...action.payload
      };
      state.notifications.push(notification);
      setTimeout(() => {
        state.notifications = state.notifications.filter(n => n.id !== notification.id);
      }, 3000);
    },
    removeNotification: (state, action) => {
      state.notifications = state.notifications.filter(n => n.id !== action.payload);
    },
    setCurrentAccountId: (state, action) => {
      state.currentAccountId = action.payload;
    }
  }
});

export const {
  openModal,
  closeModal,
  addNotification,
  removeNotification,
  setCurrentAccountId
} = uiSlice.actions;

export default uiSlice.reducer;

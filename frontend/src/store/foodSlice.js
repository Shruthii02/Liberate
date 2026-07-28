import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../api/authApi'

const formatApiError = (error, fallback) => {
  const data = error.response?.data
  if (typeof data === 'object' && data !== null) {
    if (data.detail) return data.detail
    const messages = Object.entries(data).map(
      ([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`
    )
    return messages.join(' | ')
  }
  return fallback
}

export const fetchMyEvents = createAsyncThunk(
  'food/fetchMyEvents',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/food/events/mine/')
      return data
    } catch (error) {
      return rejectWithValue(formatApiError(error, 'Failed to load your events.'))
    }
  }
)

export const createEvent = createAsyncThunk(
  'food/createEvent',
  async (eventData, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/food/events/', eventData)
      return data
    } catch (error) {
      return rejectWithValue(formatApiError(error, 'Failed to create event.'))
    }
  }
)

export const updateEvent = createAsyncThunk(
  'food/updateEvent',
  async ({ id, eventData }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/food/events/${id}/`, eventData)
      return data
    } catch (error) {
      return rejectWithValue(formatApiError(error, 'Failed to update event.'))
    }
  }
)

export const addFoodItem = createAsyncThunk(
  'food/addFoodItem',
  async ({ eventId, itemData }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/food/events/${eventId}/items/`, itemData)
      return { eventId, item: data }
    } catch (error) {
      return rejectWithValue(formatApiError(error, 'Failed to add food item.'))
    }
  }
)

export const updateListing = createAsyncThunk(
  'food/updateListing',
  async ({ id, listingData }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/food/listings/${id}/`, listingData)
      return data
    } catch (error) {
      return rejectWithValue(formatApiError(error, 'Failed to update food item.'))
    }
  }
)

// Legacy aliases used by older components
export const fetchMyListings = fetchMyEvents
export const createListing = createEvent

const foodSlice = createSlice({
  name: 'food',
  initialState: {
    events: [],
    listings: [],
    loading: false,
    creating: false,
    updating: false,
    error: null,
    successMessage: null,
  },
  reducers: {
    clearFoodMessages: (state) => {
      state.error = null
      state.successMessage = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyEvents.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchMyEvents.fulfilled, (state, action) => {
        state.loading = false
        state.events = action.payload
        state.listings = action.payload
      })
      .addCase(fetchMyEvents.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(createEvent.pending, (state) => {
        state.creating = true
        state.error = null
        state.successMessage = null
      })
      .addCase(createEvent.fulfilled, (state, action) => {
        state.creating = false
        const count = action.payload.food_items?.length || 0
        state.successMessage = `Event created with ${count} food item(s). +1 reward coin earned!`
        state.events = [action.payload, ...state.events]
        state.listings = state.events
      })
      .addCase(createEvent.rejected, (state, action) => {
        state.creating = false
        state.error = action.payload
      })
      .addCase(updateEvent.pending, (state) => {
        state.updating = true
        state.error = null
        state.successMessage = null
      })
      .addCase(updateEvent.fulfilled, (state, action) => {
        state.updating = false
        state.successMessage = 'Event updated successfully.'
        state.events = state.events.map((event) =>
          event.id === action.payload.id ? action.payload : event
        )
        state.listings = state.events
      })
      .addCase(updateEvent.rejected, (state, action) => {
        state.updating = false
        state.error = action.payload
      })
      .addCase(addFoodItem.fulfilled, (state, action) => {
        state.successMessage = 'Food item added to event.'
        const { eventId, item } = action.payload
        state.events = state.events.map((event) => {
          if (event.id !== eventId) return event
          return {
            ...event,
            food_items: [...(event.food_items || []), item],
            food_items_count: (event.food_items_count || 0) + 1,
          }
        })
        state.listings = state.events
      })
      .addCase(addFoodItem.rejected, (state, action) => {
        state.error = action.payload
      })
      .addCase(updateListing.pending, (state) => {
        state.updating = true
        state.error = null
        state.successMessage = null
      })
      .addCase(updateListing.fulfilled, (state, action) => {
        state.updating = false
        state.successMessage = 'Food item updated successfully.'
        const updated = action.payload
        state.events = state.events.map((event) => {
          if (event.id !== updated.event_id) return event
          return {
            ...event,
            food_items: (event.food_items || []).map((item) =>
              item.id === updated.id ? { ...item, ...updated } : item
            ),
          }
        })
        state.listings = state.events
      })
      .addCase(updateListing.rejected, (state, action) => {
        state.updating = false
        state.error = action.payload
      })
  },
})

export const { clearFoodMessages } = foodSlice.actions
export default foodSlice.reducer

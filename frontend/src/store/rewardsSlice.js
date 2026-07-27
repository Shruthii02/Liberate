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

export const fetchMyRewards = createAsyncThunk(
  'rewards/fetchMyRewards',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/rewards/me/')
      return data
    } catch (error) {
      return rejectWithValue(formatApiError(error, 'Failed to load rewards.'))
    }
  }
)

export const fetchLeaderboard = createAsyncThunk(
  'rewards/fetchLeaderboard',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/rewards/leaderboard/')
      return data
    } catch (error) {
      return rejectWithValue(formatApiError(error, 'Failed to load leaderboard.'))
    }
  }
)

export const fetchCertificate = createAsyncThunk(
  'rewards/fetchCertificate',
  async ({ exportMode } = {}, { rejectWithValue }) => {
    try {
      const params = exportMode ? { export: 1 } : {}
      const { data } = await api.get('/rewards/certificate/', { params })
      return data
    } catch (error) {
      return rejectWithValue(formatApiError(error, 'Failed to load certificate.'))
    }
  }
)

export const fetchPlatinumPoster = createAsyncThunk(
  'rewards/fetchPlatinumPoster',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/rewards/poster/')
      return data
    } catch (error) {
      if (error.response?.status === 400) {
        return rejectWithValue(error.response.data)
      }
      return rejectWithValue(formatApiError(error, 'Failed to load poster.'))
    }
  }
)

const rewardsSlice = createSlice({
  name: 'rewards',
  initialState: {
    summary: null,
    leaderboard: null,
    certificate: null,
    poster: null,
    loading: false,
    leaderboardLoading: false,
    certificateLoading: false,
    posterLoading: false,
    error: null,
  },
  reducers: {
    clearRewardsError: (state) => {
      state.error = null
    },
    clearCertificate: (state) => {
      state.certificate = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyRewards.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchMyRewards.fulfilled, (state, action) => {
        state.loading = false
        state.summary = action.payload
      })
      .addCase(fetchMyRewards.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(fetchLeaderboard.pending, (state) => {
        state.leaderboardLoading = true
      })
      .addCase(fetchLeaderboard.fulfilled, (state, action) => {
        state.leaderboardLoading = false
        state.leaderboard = action.payload
      })
      .addCase(fetchLeaderboard.rejected, (state, action) => {
        state.leaderboardLoading = false
        state.error = action.payload
      })
      .addCase(fetchCertificate.pending, (state) => {
        state.certificateLoading = true
        state.error = null
      })
      .addCase(fetchCertificate.fulfilled, (state, action) => {
        state.certificateLoading = false
        state.certificate = action.payload
      })
      .addCase(fetchCertificate.rejected, (state, action) => {
        state.certificateLoading = false
        state.error = typeof action.payload === 'string' ? action.payload : action.payload?.detail
      })
      .addCase(fetchPlatinumPoster.pending, (state) => {
        state.posterLoading = true
      })
      .addCase(fetchPlatinumPoster.fulfilled, (state, action) => {
        state.posterLoading = false
        state.poster = action.payload
      })
      .addCase(fetchPlatinumPoster.rejected, (state, action) => {
        state.posterLoading = false
        state.poster = null
      })
  },
})

export const { clearRewardsError, clearCertificate } = rewardsSlice.actions
export default rewardsSlice.reducer

import { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material'
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker'
import dayjs from 'dayjs'
import { useDispatch, useSelector } from 'react-redux'
import { clearFoodMessages, updateEvent } from '../../store/foodSlice'
import { LISTING_STATUS_OPTIONS } from './listingConstants'

function EditListingDialog({ open, listing: eventRow, onClose }) {
  const dispatch = useDispatch()
  const { updating, error, successMessage } = useSelector((state) => state.food)

  const [formData, setFormData] = useState({
    organization_event_name: '',
    expires_at: dayjs().add(1, 'day'),
    other_details: '',
    address: '',
    landmark: '',
    status: 'AVAILABLE',
  })

  useEffect(() => {
    if (eventRow) {
      setFormData({
        organization_event_name: eventRow.organization_event_name || '',
        expires_at: dayjs(eventRow.expires_at),
        other_details: eventRow.other_details || '',
        address: eventRow.location?.address || '',
        landmark: eventRow.location?.landmark || '',
        status: eventRow.status === 'CANCELLED' ? 'CANCELLED' : 'AVAILABLE',
      })
    }
  }, [eventRow])

  const handleChange = (field) => (event) => {
    setFormData((prev) => ({ ...prev, [field]: event.target.value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    dispatch(clearFoodMessages())

    const minutesUntilExpiry = formData.expires_at.diff(dayjs(), 'minute')
    const expiryHours = Math.max(1, Math.ceil(minutesUntilExpiry / 60))

    const payload = {
      organization_event_name: formData.organization_event_name,
      expiry_hours: expiryHours,
      other_details: formData.other_details,
      status: formData.status,
      location: {
        address: formData.address,
        latitude: eventRow.location?.latitude,
        longitude: eventRow.location?.longitude,
        landmark: formData.landmark,
      },
    }

    const result = await dispatch(updateEvent({ id: eventRow.id, eventData: payload }))
    if (updateEvent.fulfilled.match(result)) {
      onClose()
    }
  }

  if (!eventRow) return null

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Edit Event</DialogTitle>
      <Box component="form" onSubmit={handleSubmit}>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {successMessage && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {successMessage}
            </Alert>
          )}

          <TextField
            label="Event / Organization Name"
            value={formData.organization_event_name}
            onChange={handleChange('organization_event_name')}
            fullWidth
            required
            sx={{ mb: 2 }}
          />
          <DateTimePicker
            label="Expires At"
            value={formData.expires_at}
            onChange={(value) => setFormData((prev) => ({ ...prev, expires_at: value }))}
            minDateTime={dayjs()}
            sx={{ width: '100%', mb: 2 }}
          />
          <TextField
            label="Event Notes"
            value={formData.other_details}
            onChange={handleChange('other_details')}
            fullWidth
            multiline
            rows={2}
            sx={{ mb: 2 }}
          />
          <TextField
            label="Address"
            value={formData.address}
            onChange={handleChange('address')}
            fullWidth
            required
            sx={{ mb: 2 }}
          />
          <TextField
            label="Landmark"
            value={formData.landmark}
            onChange={handleChange('landmark')}
            fullWidth
            sx={{ mb: 2 }}
          />
          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>Status</InputLabel>
            <Select value={formData.status} label="Status" onChange={handleChange('status')}>
              {LISTING_STATUS_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Alert severity="info">
            Food items are managed from the event list (expand row or use + to add items).
          </Alert>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={updating}>
            {updating ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}

export default EditListingDialog

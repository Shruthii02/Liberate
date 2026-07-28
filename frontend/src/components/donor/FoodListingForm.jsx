import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import Grid from '@mui/material/Grid2'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { TimePicker } from '@mui/x-date-pickers/TimePicker'
import MyLocationIcon from '@mui/icons-material/MyLocation'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import RestaurantIcon from '@mui/icons-material/Restaurant'
import dayjs from 'dayjs'
import { clearFoodMessages, createEvent } from '../../store/foodSlice'
import { LISTING_STATUS_OPTIONS, QUANTITY_UNITS } from './listingConstants'

const emptyFoodItem = () => ({
  key: `${Date.now()}-${Math.random()}`,
  food_name: '',
  quantity: '',
  quantity_unit: 'PLATES',
  other_details: '',
  status: 'AVAILABLE',
})

const initialEventState = {
  organization_event_name: '',
  other_details: '',
  status: 'AVAILABLE',
  address: '',
  landmark: '',
}

function FoodListingForm({ embedded = false }) {
  const dispatch = useDispatch()
  const { creating, error, successMessage } = useSelector((state) => state.food)
  const [eventData, setEventData] = useState(initialEventState)
  const [foodItems, setFoodItems] = useState([emptyFoodItem()])
  const [coordinates, setCoordinates] = useState({ latitude: null, longitude: null })
  const [expiryDate, setExpiryDate] = useState(dayjs().add(1, 'day'))
  const [expiryTime, setExpiryTime] = useState(dayjs().add(2, 'hour'))
  const [validationError, setValidationError] = useState('')
  const [locating, setLocating] = useState(false)
  const [locationMessage, setLocationMessage] = useState('')

  useEffect(() => {
    if (successMessage) {
      setEventData(initialEventState)
      setFoodItems([emptyFoodItem()])
      setCoordinates({ latitude: null, longitude: null })
      setExpiryDate(dayjs().add(1, 'day'))
      setExpiryTime(dayjs().add(2, 'hour'))
      setLocationMessage('')
    }
  }, [successMessage])

  const handleEventChange = (field) => (event) => {
    setEventData((prev) => ({ ...prev, [field]: event.target.value }))
    setValidationError('')
    dispatch(clearFoodMessages())
  }

  const handleItemChange = (key, field) => (event) => {
    setFoodItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, [field]: event.target.value } : item))
    )
    setValidationError('')
  }

  const addFoodItem = () => {
    setFoodItems((prev) => [...prev, emptyFoodItem()])
  }

  const removeFoodItem = (key) => {
    setFoodItems((prev) => (prev.length <= 1 ? prev : prev.filter((item) => item.key !== key)))
  }

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setValidationError('Geolocation is not supported by your browser.')
      return
    }

    setLocating(true)
    setValidationError('')
    setLocationMessage('')

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
        setLocationMessage('Current location captured successfully.')
        setLocating(false)
      },
      () => {
        setValidationError('Unable to access your location. Please allow GPS permission.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const buildExpiryDateTime = () =>
    expiryDate
      .hour(expiryTime.hour())
      .minute(expiryTime.minute())
      .second(0)
      .millisecond(0)

  const handleSubmit = (event) => {
    event.preventDefault()
    dispatch(clearFoodMessages())
    setValidationError('')

    if (!eventData.organization_event_name.trim()) {
      setValidationError('Event / organization name is required.')
      return
    }
    if (!eventData.address.trim()) {
      setValidationError('Pickup address is required.')
      return
    }
    if (coordinates.latitude === null || coordinates.longitude === null) {
      setValidationError('Please click "Use My Current Location" to set the pickup point.')
      return
    }

    for (let i = 0; i < foodItems.length; i += 1) {
      const item = foodItems[i]
      if (!item.food_name.trim()) {
        setValidationError(`Food item ${i + 1}: name is required.`)
        return
      }
      if (!item.quantity || Number(item.quantity) <= 0) {
        setValidationError(`Food item ${i + 1}: quantity must be greater than 0.`)
        return
      }
    }

    const expiryDateTime = buildExpiryDateTime()
    const minutesUntilExpiry = expiryDateTime.diff(dayjs(), 'minute')
    if (minutesUntilExpiry <= 0) {
      setValidationError('Expiry date and time must be in the future.')
      return
    }

    const expiryHours = Math.max(1, Math.ceil(minutesUntilExpiry / 60))

    dispatch(
      createEvent({
        organization_event_name: eventData.organization_event_name.trim(),
        expiry_hours: expiryHours,
        status: eventData.status,
        other_details: eventData.other_details.trim(),
        location: {
          address: eventData.address.trim(),
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
          landmark: eventData.landmark.trim(),
        },
        items: foodItems.map((item) => ({
          food_name: item.food_name.trim(),
          quantity: Number(item.quantity),
          quantity_unit: item.quantity_unit,
          other_details: item.other_details.trim(),
          status: item.status,
        })),
      })
    )
  }

  const formContent = (
    <>
      {!embedded && (
        <>
          <Typography variant="h6" gutterBottom>
            Register Food Event
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Create one event and add all food items under it (e.g. chapathi, curry, cake).
          </Typography>
        </>
      )}

      {(error || validationError) && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {validationError || error}
        </Alert>
      )}

      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
          Event Details
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 8 }}>
            <TextField
              required
              fullWidth
              label="Event / Organization Name"
              placeholder="e.g. School Annual Day, Wedding Reception"
              value={eventData.organization_event_name}
              onChange={handleEventChange('organization_event_name')}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormControl fullWidth required>
              <InputLabel id="event-status-label">Event Status</InputLabel>
              <Select
                labelId="event-status-label"
                label="Event Status"
                value={eventData.status}
                onChange={handleEventChange('status')}
              >
                {LISTING_STATUS_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <DatePicker
              label="Expiry Date"
              value={expiryDate}
              onChange={(value) => value && setExpiryDate(value)}
              minDate={dayjs()}
              slotProps={{ textField: { fullWidth: true, required: true } }}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TimePicker
              label="Expiry Time"
              value={expiryTime}
              onChange={(value) => value && setExpiryTime(value)}
              ampm
              slotProps={{ textField: { fullWidth: true, required: true } }}
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
          <LocationOnIcon color="primary" />
          <Typography variant="subtitle1" fontWeight={700}>
            Pickup Location
          </Typography>
        </Stack>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 8 }}>
            <TextField
              required
              fullWidth
              label="Address"
              value={eventData.address}
              onChange={handleEventChange('address')}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              fullWidth
              label="Landmark (optional)"
              value={eventData.landmark}
              onChange={handleEventChange('landmark')}
            />
          </Grid>
          <Grid size={12}>
            <Button
              variant="outlined"
              startIcon={locating ? <CircularProgress size={18} /> : <MyLocationIcon />}
              onClick={handleUseCurrentLocation}
              disabled={locating}
            >
              Use My Current Location
            </Button>
            {locationMessage && (
              <Typography variant="caption" color="success.main" sx={{ ml: 2 }}>
                {locationMessage}
              </Typography>
            )}
          </Grid>
          <Grid size={12}>
            <TextField
              fullWidth
              multiline
              minRows={2}
              label="Event Notes (optional)"
              placeholder="Pickup instructions, contact person..."
              value={eventData.other_details}
              onChange={handleEventChange('other_details')}
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ sm: 'center' }}
          spacing={1}
          sx={{ mb: 2 }}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <RestaurantIcon color="primary" />
            <Typography variant="subtitle1" fontWeight={700}>
              Food Items ({foodItems.length})
            </Typography>
          </Stack>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={addFoodItem}>
            Add Food Item
          </Button>
        </Stack>

        <Stack spacing={2}>
          {foodItems.map((item, index) => (
            <Paper
              key={item.key}
              elevation={0}
              sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Typography variant="subtitle2" fontWeight={700}>
                  Item {index + 1}
                </Typography>
                <IconButton
                  size="small"
                  color="error"
                  disabled={foodItems.length <= 1}
                  onClick={() => removeFoodItem(item.key)}
                  aria-label="Remove food item"
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </Stack>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 5 }}>
                  <TextField
                    required
                    fullWidth
                    label="Food Name"
                    placeholder="e.g. Chapathi, Curry, Cake"
                    value={item.food_name}
                    onChange={handleItemChange(item.key, 'food_name')}
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 2 }}>
                  <TextField
                    required
                    fullWidth
                    type="number"
                    label="Qty"
                    inputProps={{ min: 1 }}
                    value={item.quantity}
                    onChange={handleItemChange(item.key, 'quantity')}
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 2 }}>
                  <FormControl fullWidth required>
                    <InputLabel id={`unit-${item.key}`}>Unit</InputLabel>
                    <Select
                      labelId={`unit-${item.key}`}
                      label="Unit"
                      value={item.quantity_unit}
                      onChange={handleItemChange(item.key, 'quantity_unit')}
                    >
                      {QUANTITY_UNITS.map((unit) => (
                        <MenuItem key={unit.value} value={unit.value}>
                          {unit.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <FormControl fullWidth>
                    <InputLabel id={`status-${item.key}`}>Status</InputLabel>
                    <Select
                      labelId={`status-${item.key}`}
                      label="Status"
                      value={item.status}
                      onChange={handleItemChange(item.key, 'status')}
                    >
                      {LISTING_STATUS_OPTIONS.map((option) => (
                        <MenuItem key={option.value} value={option.value}>
                          {option.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Item notes (optional)"
                    value={item.other_details}
                    onChange={handleItemChange(item.key, 'other_details')}
                  />
                </Grid>
              </Grid>
            </Paper>
          ))}
        </Stack>

        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={creating}
          sx={{ mt: 3, minWidth: 200 }}
        >
          {creating ? <CircularProgress size={24} color="inherit" /> : 'Create Event'}
        </Button>
      </Box>
    </>
  )

  if (embedded) {
    return formContent
  }

  return (
    <Paper elevation={2} sx={{ p: { xs: 2, md: 3 } }}>
      {formContent}
    </Paper>
  )
}

export default FoodListingForm

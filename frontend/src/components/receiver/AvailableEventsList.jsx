import { useState } from 'react'
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Stack,
  Typography,
} from '@mui/material'
import Grid from '@mui/material/Grid2'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import RestaurantIcon from '@mui/icons-material/Restaurant'
import dayjs from 'dayjs'
import EventRespondDialog from './EventRespondDialog'
import { STATUS_COLORS, formatStatusLabel, formatUnit } from '../donor/listingConstants'

function AvailableEventsList({ listings: events, loading, profileComplete, onGoToProfile }) {
  const [selectedItem, setSelectedItem] = useState(null)
  const [selectedEventName, setSelectedEventName] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)

  const handleRespond = (eventRow, item) => {
    setSelectedItem({
      ...item,
      organization_event_name: eventRow.organization_event_name,
      expires_at: eventRow.expires_at,
      location: eventRow.location,
    })
    setSelectedEventName(eventRow.organization_event_name)
    setDialogOpen(true)
  }

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Box>
    )
  }

  const visibleEvents = (events || []).filter((e) => (e.food_items || []).length > 0)

  if (!visibleEvents.length) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="body1" color="text.secondary">
          No available events right now. Check back later or view your notifications.
        </Typography>
      </Box>
    )
  }

  return (
    <>
      <Grid container spacing={2}>
        {visibleEvents.map((eventRow) => (
          <Grid key={eventRow.id} size={{ xs: 12, md: 6 }}>
            <Card
              elevation={0}
              sx={{
                height: '100%',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
              }}
            >
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
                  <Box>
                    <Typography variant="h6" fontWeight={600}>
                      {eventRow.organization_event_name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {(eventRow.food_items || []).length} food item(s) available
                    </Typography>
                  </Box>
                  <Chip
                    label={formatStatusLabel(eventRow.status)}
                    color={STATUS_COLORS[eventRow.status] || 'default'}
                    size="small"
                  />
                </Stack>

                <Stack spacing={0.5} sx={{ mb: 2 }}>
                  <Stack direction="row" alignItems="center" spacing={0.5}>
                    <AccessTimeIcon fontSize="small" color="action" />
                    <Typography variant="body2">
                      Expires: {dayjs(eventRow.expires_at).format('DD MMM YYYY, hh:mm A')}
                    </Typography>
                  </Stack>
                  <Stack direction="row" alignItems="flex-start" spacing={0.5}>
                    <LocationOnIcon fontSize="small" color="action" sx={{ mt: 0.2 }} />
                    <Box>
                      <Typography variant="body2">{eventRow.location?.address}</Typography>
                      {eventRow.location?.landmark && (
                        <Typography variant="caption" color="text.secondary">
                          {eventRow.location.landmark}
                        </Typography>
                      )}
                    </Box>
                  </Stack>
                </Stack>

                <Divider sx={{ mb: 1.5 }} />
                <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 1 }}>
                  <RestaurantIcon fontSize="small" color="primary" />
                  <Typography variant="subtitle2" fontWeight={700}>
                    Food Items
                  </Typography>
                </Stack>

                <Stack spacing={1.5}>
                  {(eventRow.food_items || []).map((item) => (
                    <Box
                      key={item.id}
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: 'action.hover',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 1,
                      }}
                    >
                      <Box>
                        <Typography fontWeight={600}>{item.food_name}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {item.remaining_quantity} {formatUnit(item.quantity_unit)} available
                          {' '}(of {item.quantity})
                        </Typography>
                      </Box>
                      <Button size="small" variant="contained" onClick={() => handleRespond(eventRow, item)}>
                        Respond
                      </Button>
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <EventRespondDialog
        listing={selectedItem}
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onGoToProfile={onGoToProfile}
        profileComplete={profileComplete}
        eventName={selectedEventName}
      />
    </>
  )
}

export default AvailableEventsList

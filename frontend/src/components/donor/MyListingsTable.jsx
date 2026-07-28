import { Fragment, useState } from 'react'
import { useDispatch } from 'react-redux'
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import ExpandLessIcon from '@mui/icons-material/ExpandLess'
import AddIcon from '@mui/icons-material/Add'
import dayjs from 'dayjs'
import EditListingDialog from './EditListingDialog'
import { addFoodItem } from '../../store/foodSlice'
import { STATUS_COLORS, formatStatusLabel, formatUnit, QUANTITY_UNITS } from './listingConstants'

function MyListingsTable({ listings: events, loading, embedded = false }) {
  const dispatch = useDispatch()
  const [expandedId, setExpandedId] = useState(null)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [editOpen, setEditOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [addEventId, setAddEventId] = useState(null)
  const [newItem, setNewItem] = useState({
    food_name: '',
    quantity: '',
    quantity_unit: 'PLATES',
    other_details: '',
  })

  const handleEdit = (eventRow) => {
    setSelectedEvent(eventRow)
    setEditOpen(true)
  }

  const handleCloseEdit = () => {
    setEditOpen(false)
    setSelectedEvent(null)
  }

  const openAddItem = (eventId) => {
    setAddEventId(eventId)
    setNewItem({ food_name: '', quantity: '', quantity_unit: 'PLATES', other_details: '' })
    setAddOpen(true)
  }

  const handleAddItem = () => {
    if (!newItem.food_name.trim() || !newItem.quantity || Number(newItem.quantity) <= 0) return
    dispatch(
      addFoodItem({
        eventId: addEventId,
        itemData: {
          food_name: newItem.food_name.trim(),
          quantity: Number(newItem.quantity),
          quantity_unit: newItem.quantity_unit,
          other_details: newItem.other_details.trim(),
          status: 'AVAILABLE',
        },
      })
    )
    setAddOpen(false)
  }

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Box>
    )
  }

  if (!events?.length) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="body1" color="text.secondary">
          No events yet. Register an event and add food items in the Register Event tab.
        </Typography>
      </Box>
    )
  }

  return (
    <>
      {!embedded && (
        <>
          <Typography variant="h6" gutterBottom>
            My Events
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Each event can contain multiple food items.
          </Typography>
        </>
      )}

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell width={40} />
              <TableCell>Event</TableCell>
              <TableCell>Food Items</TableCell>
              <TableCell>Expires At</TableCell>
              <TableCell>Location</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {events.map((eventRow) => {
              const expanded = expandedId === eventRow.id
              const items = eventRow.food_items || []
              return (
                <Fragment key={eventRow.id}>
                  <TableRow hover>
                    <TableCell>
                      <IconButton size="small" onClick={() => setExpandedId(expanded ? null : eventRow.id)}>
                        {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                      </IconButton>
                    </TableCell>
                    <TableCell>
                      <Typography fontWeight={600}>{eventRow.organization_event_name}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={`${items.length} item(s)`} size="small" color="primary" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      {dayjs(eventRow.expires_at).format('DD MMM YYYY, hh:mm A')}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{eventRow.location?.address}</Typography>
                      {eventRow.location?.landmark && (
                        <Typography variant="caption" color="text.secondary">
                          {eventRow.location.landmark}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={formatStatusLabel(eventRow.status)}
                        color={STATUS_COLORS[eventRow.status] || 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Add food item">
                        <IconButton size="small" color="primary" onClick={() => openAddItem(eventRow.id)}>
                          <AddIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit event">
                        <IconButton size="small" color="primary" onClick={() => handleEdit(eventRow)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={7} sx={{ py: 0, borderBottom: expanded ? undefined : 'none' }}>
                      <Collapse in={expanded} timeout="auto" unmountOnExit>
                        <Box sx={{ py: 2, px: 1 }}>
                          {items.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">
                              No food items yet.
                            </Typography>
                          ) : (
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Food</TableCell>
                                  <TableCell>Qty / Remaining</TableCell>
                                  <TableCell>Claims</TableCell>
                                  <TableCell>Status</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {items.map((item) => {
                                  const remaining = item.remaining_quantity ?? item.quantity
                                  const accepted = (item.claims || []).filter((c) => c.response === 'ACCEPTED')
                                  return (
                                    <TableRow key={item.id}>
                                      <TableCell>{item.food_name}</TableCell>
                                      <TableCell>
                                        {remaining !== item.quantity
                                          ? `${remaining} / ${item.quantity} ${formatUnit(item.quantity_unit)}`
                                          : `${item.quantity} ${formatUnit(item.quantity_unit)}`}
                                      </TableCell>
                                      <TableCell>
                                        {accepted.length
                                          ? accepted.map((c, i) => (
                                              <Typography key={i} variant="caption" display="block">
                                                {c.receiver_full_name || c.receiver_username} — {c.accepted_quantity}
                                              </Typography>
                                            ))
                                          : '—'}
                                      </TableCell>
                                      <TableCell>
                                        <Chip
                                          label={formatStatusLabel(item.status)}
                                          color={STATUS_COLORS[item.status] || 'default'}
                                          size="small"
                                        />
                                      </TableCell>
                                    </TableRow>
                                  )
                                })}
                              </TableBody>
                            </Table>
                          )}
                        </Box>
                      </Collapse>
                    </TableCell>
                  </TableRow>
                </Fragment>
              )
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <EditListingDialog listing={selectedEvent} open={editOpen} onClose={handleCloseEdit} />

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Add Food Item</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Food Name"
              fullWidth
              value={newItem.food_name}
              onChange={(e) => setNewItem((p) => ({ ...p, food_name: e.target.value }))}
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Quantity"
                type="number"
                fullWidth
                value={newItem.quantity}
                onChange={(e) => setNewItem((p) => ({ ...p, quantity: e.target.value }))}
              />
              <FormControl fullWidth>
                <InputLabel>Unit</InputLabel>
                <Select
                  label="Unit"
                  value={newItem.quantity_unit}
                  onChange={(e) => setNewItem((p) => ({ ...p, quantity_unit: e.target.value }))}
                >
                  {QUANTITY_UNITS.map((u) => (
                    <MenuItem key={u.value} value={u.value}>
                      {u.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
            <TextField
              label="Notes (optional)"
              fullWidth
              value={newItem.other_details}
              onChange={(e) => setNewItem((p) => ({ ...p, other_details: e.target.value }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleAddItem}>
            Add Item
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export default MyListingsTable

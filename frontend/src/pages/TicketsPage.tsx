import axios from 'axios';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import TicketForm from '../components/TicketForm';
import { useAuth } from '../contexts/AuthContext';
import { pageSizes, ticketPriorities, ticketStatuses, TicketFormValues } from '../schemas/ticket';
import {
  changeTicketStatus,
  createTicket,
  deleteTicket,
  getTicket,
  listOrganizationUsers,
  listTickets,
} from '../services/ticketApi';
import { Ticket, TicketListFilters, TicketPriority, TicketStatus, User } from '../types';

const statusLabelMap: Record<TicketStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

const priorityLabelMap: Record<TicketPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

const statusStyles: Record<TicketStatus, string> = {
  open: 'bg-amber-100 text-amber-800',
  in_progress: 'bg-sky-100 text-sky-800',
  resolved: 'bg-emerald-100 text-emerald-800',
  closed: 'bg-slate-200 text-slate-700',
};

const priorityStyles: Record<TicketPriority, string> = {
  low: 'bg-slate-100 text-slate-700',
  medium: 'bg-indigo-100 text-indigo-700',
  high: 'bg-orange-100 text-orange-700',
  critical: 'bg-rose-100 text-rose-700',
};

const allowedTransitions: Record<TicketStatus, TicketStatus[]> = {
  open: ['in_progress'],
  in_progress: ['resolved'],
  resolved: ['in_progress', 'closed'],
  closed: [],
};

function formatDate(date?: string | null) {
  if (!date) {
    return 'N/A';
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'N/A';
  }

  return new Intl.DateTimeFormat('cs-CZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsedDate);
}

function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[status]}`}>
      {statusLabelMap[status]}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${priorityStyles[priority]}`}
    >
      {priorityLabelMap[priority]}
    </span>
  );
}

function InlineErrorAlert({ message }: { message: string }) {
  return <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</div>;
}

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">
        {hasFilters ? 'No tickets match these filters' : 'No tickets yet'}
      </h3>
      <p className="mt-2 text-sm text-slate-500">
        {hasFilters
          ? 'Try a different status or priority to broaden the result set.'
          : 'Create the first ticket to start tracking issues for your organization.'}
      </p>
    </div>
  );
}

function getApiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

export default function TicketsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [ticketItems, setTicketItems] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isListLoading, setIsListLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [usersError, setUsersError] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [modalError, setModalError] = useState('');

  const currentStatus = searchParams.get('status');
  const currentPriority = searchParams.get('priority');
  const currentPage = Number(searchParams.get('page') || '1');
  const currentPageSize = Number(searchParams.get('pageSize') || '5');
  const currentModal = searchParams.get('modal');
  const currentTicketId = searchParams.get('ticketId');

  const filters = useMemo<TicketListFilters>(() => {
    const pageSize = pageSizes.find((size) => size === currentPageSize) ?? 5;

    return {
      status: ticketStatuses.includes(currentStatus as TicketStatus)
        ? (currentStatus as TicketStatus)
        : undefined,
      priority: ticketPriorities.includes(currentPriority as TicketPriority)
        ? (currentPriority as TicketPriority)
        : undefined,
      page: Number.isFinite(currentPage) && currentPage > 0 ? currentPage : 1,
      pageSize,
    };
  }, [currentPage, currentPageSize, currentPriority, currentStatus]);

  const isCreateModalOpen = currentModal === 'create';
  const isDetailModalOpen = currentModal === 'detail' && !!currentTicketId;
  const hasActiveFilters = !!filters.status || !!filters.priority;
  const canGoPrev = filters.page > 1;
  const canGoNext = filters.page < totalPages;
  const displayedCount = ticketItems.length;

  const updateSearchParams = useCallback(
    (updates: Record<string, string | null>) => {
      const nextParams = new URLSearchParams(searchParams);

      Object.entries(updates).forEach(([key, value]) => {
        if (!value) {
          nextParams.delete(key);
        } else {
          nextParams.set(key, value);
        }
      });

      setSearchParams(nextParams);
    },
    [searchParams, setSearchParams]
  );

  const fetchTickets = useCallback(async () => {
    setIsListLoading(true);
    setListError('');

    try {
      const response = await listTickets(filters);
      setTicketItems(response.items);
      setTotal(response.meta.total);
      setTotalPages(response.meta.totalPages);

      if (filters.page > response.meta.totalPages && response.meta.totalPages > 0) {
        updateSearchParams({ page: String(response.meta.totalPages) });
      }
    } catch (error) {
      setListError(getApiErrorMessage(error, 'Unable to load tickets.'));
    } finally {
      setIsListLoading(false);
    }
  }, [filters, updateSearchParams]);

  useEffect(() => {
    void fetchTickets();
  }, [fetchTickets]);

  useEffect(() => {
    void listOrganizationUsers()
      .then((items) => {
        setUsers(items);
        setUsersError('');
      })
      .catch((error) => {
        setUsersError(getApiErrorMessage(error, 'Unable to load organization members.'));
      });
  }, []);

  useEffect(() => {
    if (!isDetailModalOpen || !currentTicketId) {
      setSelectedTicket(null);
      setDetailError('');
      return;
    }

    setIsDetailLoading(true);
    setDetailError('');

    void getTicket(currentTicketId)
      .then((ticket) => {
        setSelectedTicket(ticket);
      })
      .catch((error) => {
        setDetailError(getApiErrorMessage(error, 'Unable to load ticket details.'));
      })
      .finally(() => {
        setIsDetailLoading(false);
      });
  }, [currentTicketId, isDetailModalOpen]);

  const handleFilterChange = (key: 'status' | 'priority', value: string) => {
    updateSearchParams({
      [key]: value || null,
      page: '1',
    });
  };

  const handlePageSizeChange = (value: string) => {
    updateSearchParams({ pageSize: value, page: '1' });
  };

  const handleOpenCreateModal = () => {
    setModalError('');
    updateSearchParams({ modal: 'create', ticketId: null });
  };

  const handleOpenDetailModal = (ticketId: string) => {
    setModalError('');
    updateSearchParams({ modal: 'detail', ticketId });
  };

  const handleCloseModal = () => {
    setModalError('');
    updateSearchParams({ modal: null, ticketId: null });
  };

  const handleCreateTicket = async (values: TicketFormValues) => {
    setIsCreating(true);
    setModalError('');

    try {
      const createdTicket = await createTicket(values);
      await fetchTickets();
      updateSearchParams({ modal: 'detail', ticketId: createdTicket.id });
    } catch (error) {
      setModalError(getApiErrorMessage(error, 'Unable to create ticket.'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleChangeStatus = async (status: TicketStatus) => {
    if (!selectedTicket) {
      return;
    }

    setIsChangingStatus(true);
    setModalError('');

    try {
      const updatedTicket = await changeTicketStatus(selectedTicket.id, status);
      setSelectedTicket(updatedTicket);
      await fetchTickets();
    } catch (error) {
      setModalError(getApiErrorMessage(error, 'Unable to change ticket status.'));
    } finally {
      setIsChangingStatus(false);
    }
  };

  const handleDeleteTicket = async () => {
    if (!selectedTicket) {
      return;
    }

    const confirmed = window.confirm('Delete this ticket? This action cannot be undone.');
    if (!confirmed) {
      return;
    }

    setIsDeleting(true);
    setModalError('');

    try {
      await deleteTicket(selectedTicket.id);
      handleCloseModal();
      await fetchTickets();
    } catch (error) {
      setModalError(getApiErrorMessage(error, 'Unable to delete ticket.'));
    } finally {
      setIsDeleting(false);
    }
  };

  const detailStatusActions = selectedTicket ? allowedTransitions[selectedTicket.status] : [];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-blue-100 bg-blue-50 p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <h1 className="text-3xl font-semibold text-slate-900">Tickets</h1>
              <span className="inline-flex w-fit rounded-full bg-white px-3 py-1 text-sm font-medium text-blue-700 shadow-sm ring-1 ring-blue-100">
                {total} tickets
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-sm text-slate-500">
              Review issues across your organization, filter by status and priority, and handle changes without leaving the list.
            </p>
          </div>
          <div className="flex items-start">
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              New ticket
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="grid gap-3 md:grid-cols-2 xl:flex-1">
            <div className="flex items-center gap-3">
              <label htmlFor="status-filter" className="shrink-0 text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                id="status-filter"
                value={filters.status || ''}
                onChange={(event) => handleFilterChange('status', event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">All statuses</option>
                {ticketStatuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabelMap[status]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-3">
              <label htmlFor="priority-filter" className="shrink-0 text-sm font-medium text-slate-700">
                Priority
              </label>
              <select
                id="priority-filter"
                value={filters.priority || ''}
                onChange={(event) => handleFilterChange('priority', event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">All priorities</option>
                {ticketPriorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {priorityLabelMap[priority]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end xl:items-end">
            <button
              type="button"
              onClick={() => updateSearchParams({ status: null, priority: null, page: '1' })}
              className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
            >
              Reset filters
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        {listError && <InlineErrorAlert message={listError} />}

        {isListLoading ? (
          <div className="grid gap-4">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="animate-pulse rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="h-5 w-40 rounded bg-slate-200" />
                <div className="mt-3 h-4 w-64 rounded bg-slate-100" />
                <div className="mt-4 h-4 w-28 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : ticketItems.length === 0 ? (
          <EmptyState hasFilters={hasActiveFilters} />
        ) : (
          <div className="grid gap-4">
            {ticketItems.map((ticket) => (
              <button
                key={ticket.id}
                type="button"
                onClick={() => handleOpenDetailModal(ticket.id)}
                className="cursor-pointer rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-slate-300 hover:shadow-md"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">{ticket.title}</h2>
                      <StatusBadge status={ticket.status} />
                      <PriorityBadge priority={ticket.priority} />
                    </div>
                    <p className="mt-2 text-sm text-slate-500">
                      {ticket.description || 'No description provided.'}
                    </p>
                  </div>
                  <div className="grid gap-1 text-sm text-slate-500 sm:grid-cols-2 lg:min-w-[280px] lg:grid-cols-1">
                    <p>
                      <span className="font-medium text-slate-700">Creator:</span>{' '}
                      {ticket.creator?.name || 'Unknown'}
                    </p>
                    <p>
                      <span className="font-medium text-slate-700">Assignee:</span>{' '}
                      {ticket.assignee?.name || 'Unassigned'}
                    </p>
                    <p>
                      <span className="font-medium text-slate-700">Created:</span>{' '}
                      {formatDate(ticket.created_at)}
                    </p>
                    <p>
                      <span className="font-medium text-slate-700">Updated:</span>{' '}
                      {formatDate(ticket.updated_at)}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="rounded-3xl border border-blue-100 bg-blue-50 px-5 py-4 shadow-sm">
          <div className="grid gap-4 lg:grid-cols-3 lg:items-center">
            <div className="text-center text-sm text-slate-600 lg:text-left lg:justify-self-start">
              Showing {displayedCount} of {total} results
            </div>

            <div className="flex items-center justify-center gap-2 lg:justify-self-center">
              <button
                type="button"
                disabled={!canGoPrev}
                onClick={() => updateSearchParams({ page: String(filters.page - 1) })}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!canGoNext}
                onClick={() => updateSearchParams({ page: String(filters.page + 1) })}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>

            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:justify-center lg:justify-self-end">
              <span className="rounded-full bg-white px-3 py-1 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-blue-100">
                Stránka {Math.min(filters.page, totalPages)} z {totalPages}
              </span>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <span>Per page</span>
                <select
                  value={String(filters.pageSize)}
                  onChange={(event) => handlePageSizeChange(event.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  {pageSizes.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </div>
      </section>

      {isCreateModalOpen && (
        <Modal title="Create ticket" onClose={handleCloseModal}>
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">New issue</h3>
              <p className="mt-1 text-sm text-slate-500">
                Capture the problem, assign an owner if needed, and keep the list context intact.
              </p>
            </div>
            {modalError && <InlineErrorAlert message={modalError} />}
            {usersError && <InlineErrorAlert message={usersError} />}
            <TicketForm
              users={users}
              isSubmitting={isCreating}
              submitLabel="Create ticket"
              onSubmit={handleCreateTicket}
            />
          </div>
        </Modal>
      )}

      {isDetailModalOpen && (
        <Modal title="Ticket detail" onClose={handleCloseModal}>
          {modalError && <InlineErrorAlert message={modalError} />}
          {isDetailLoading ? (
            <div className="space-y-3">
              <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
            </div>
          ) : detailError ? (
            <InlineErrorAlert message={detailError} />
          ) : selectedTicket ? (
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-2xl font-semibold text-slate-900">{selectedTicket.title}</h3>
                  <StatusBadge status={selectedTicket.status} />
                  <PriorityBadge priority={selectedTicket.priority} />
                </div>
                <p className="text-sm text-slate-500">
                  Created by {selectedTicket.creator?.name || 'Unknown'} on {formatDate(selectedTicket.created_at)}
                </p>
              </div>

              <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
                <section className="rounded-2xl bg-slate-50 p-4">
                  <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Description</h4>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {selectedTicket.description || 'No description provided.'}
                  </p>
                </section>

                <section className="space-y-4 rounded-2xl border border-slate-200 p-4">
                  <div>
                    <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Metadata</h4>
                    <dl className="mt-3 grid gap-3 text-sm text-slate-600">
                      <div className="rounded-2xl bg-slate-50 px-3 py-2">
                        <dt className="font-medium text-slate-800">Assignee</dt>
                        <dd className="mt-1">{selectedTicket.assignee?.name || 'Unassigned'}</dd>
                      </div>
                      <div className="rounded-2xl bg-slate-50 px-3 py-2">
                        <dt className="font-medium text-slate-800">Creator</dt>
                        <dd className="mt-1">{selectedTicket.creator?.name || 'Unknown'}</dd>
                      </div>
                      <div className="rounded-2xl bg-slate-50 px-3 py-2">
                        <dt className="font-medium text-slate-800">Created</dt>
                        <dd className="mt-1">{formatDate(selectedTicket.created_at)}</dd>
                      </div>
                      <div className="rounded-2xl bg-slate-50 px-3 py-2">
                        <dt className="font-medium text-slate-800">Updated</dt>
                        <dd className="mt-1">{formatDate(selectedTicket.updated_at)}</dd>
                      </div>
                    </dl>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Status actions</h4>
                    {detailStatusActions.length === 0 ? (
                      <p className="mt-2 text-sm text-slate-500">This ticket is already in its terminal state.</p>
                    ) : (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {detailStatusActions.map((status) => (
                          <button
                            key={status}
                            type="button"
                            disabled={isChangingStatus}
                            onClick={() => handleChangeStatus(status)}
                            className="rounded-full border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isChangingStatus ? 'Updating...' : `Move to ${statusLabelMap[status]}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {selectedTicket.created_by_id === user?.id && (
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={handleDeleteTicket}
                      className="w-full rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isDeleting ? 'Deleting...' : 'Delete ticket'}
                    </button>
                  )}
                </section>
              </div>
            </div>
          ) : null}
        </Modal>
      )}
    </div>
  );
}

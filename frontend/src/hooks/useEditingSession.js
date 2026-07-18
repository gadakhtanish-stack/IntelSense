import { useEffect, useRef, useState, useCallback } from 'react';
import editingSessionService from '../services/editingSessionService';
import conflictResolutionService from '../services/conflictResolutionService';

/**
 * Hook for managing editing sessions
 */
export const useEditingSession = (reviewId, userId, userName) => {
  const [activeEditors, setActiveEditors] = useState([]);
  const [isBeingEdited, setIsBeingEdited] = useState(false);
  const sessionIdRef = useRef(null);

  useEffect(() => {
    // Start editing session
    sessionIdRef.current = editingSessionService.startEditingSession(reviewId, userId, userName);
    setIsBeingEdited(true);

    // Get active editors
    const editors = editingSessionService.getActiveEditorsForReview(reviewId);
    setActiveEditors(editors);

    return () => {
      // End session on unmount
      if (sessionIdRef.current) {
        editingSessionService.endEditingSession(sessionIdRef.current);
        setIsBeingEdited(false);
      }
    };
  }, [reviewId, userId, userName]);

  const broadcastEdit = useCallback(
    (changes, version) => {
      editingSessionService.broadcastEditChange(reviewId, changes, version);
    },
    [reviewId]
  );

  const subscribeToChanges = useCallback(
    (callback) => {
      return editingSessionService.subscribeToReviewChanges(reviewId, callback);
    },
    [reviewId]
  );

  return {
    sessionId: sessionIdRef.current,
    isBeingEdited,
    activeEditors,
    broadcastEdit,
    subscribeToChanges,
  };
};

/**
 * Hook for handling optimistic updates with conflict resolution
 */
export const useOptimisticUpdate = (entityId, initialData) => {
  const [data, setData] = useState(initialData);
  const [conflict, setConflict] = useState(null);
  const [isSynced, setIsSynced] = useState(true);
  const rollbackRef = useRef(null);

  // Register entity
  useEffect(() => {
    if (initialData) {
      conflictResolutionService.registerEntity(entityId, 1, initialData);
      setData(initialData);
    }
  }, [entityId, initialData]);

  const updateOptimistic = useCallback(
    (changes) => {
      setIsSynced(false);

      // Create optimistic update
      const update = conflictResolutionService.optimisticUpdate(entityId, changes);

      if (update) {
        rollbackRef.current = update.rollback;
        setData((prev) => ({ ...prev, ...changes }));
      }

      return update;
    },
    [entityId]
  );

  const commitUpdate = useCallback(() => {
    if (rollbackRef.current) {
      const update = conflictResolutionService.optimisticUpdate(entityId, data);
      update.commit();
      rollbackRef.current = null;
      setIsSynced(true);
    }
  }, [entityId, data]);

  const rollbackUpdate = useCallback(() => {
    if (rollbackRef.current) {
      rollbackRef.current();
      rollbackRef.current = null;
      setIsSynced(false);
    }
  }, []);

  const handleServerVersion = useCallback(
    (version, serverData) => {
      const result = conflictResolutionService.applyServerVersion(entityId, version, serverData);

      if (result.hasConflict) {
        setConflict(result);
        setData(result.serverData);
      } else {
        setData(serverData);
        setConflict(null);
        setIsSynced(true);
      }

      return result;
    },
    [entityId]
  );

  const resolveConflict = useCallback(
    (resolution) => {
      setConflict(null);
      if (resolution === 'local') {
        commitUpdate();
      } else if (resolution === 'remote') {
        setData(conflict.serverData);
        setIsSynced(true);
      } else if (resolution === 'merge') {
        // Manual merge provided
        setData(resolution.merged);
        setIsSynced(true);
      }
    },
    [conflict, commitUpdate]
  );

  return {
    data,
    conflict,
    isSynced,
    updateOptimistic,
    commitUpdate,
    rollbackUpdate,
    handleServerVersion,
    resolveConflict,
  };
};

/**
 * Hook for syncing changes to server
 */
export const useSyncChanges = (entityId, onSync) => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setError] = useState(null);

  const sync = useCallback(async () => {
    setIsSyncing(true);
    setError(null);

    try {
      const pendingChanges = conflictResolutionService.getPendingChanges(entityId);

      if (pendingChanges.length > 0) {
        // Call the provided onSync function
        await onSync(pendingChanges);

        // Clear pending after successful sync
        conflictResolutionService.clearPendingChanges(entityId);
      }
    } catch (error) {
      setError(error.message || 'Sync failed');
      console.error('Sync error:', error);
    } finally {
      setIsSyncing(false);
    }
  }, [entityId, onSync]);

  return { isSyncing, syncError, sync };
};

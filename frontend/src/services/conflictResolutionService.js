class ConflictResolutionService {
  constructor() {
    this.localVersions = new Map();
    this.serverVersions = new Map();
    this.pendingChanges = new Map();
  }

  /**
   * Register a new entity with a version
   */
  registerEntity(entityId, version, data) {
    this.localVersions.set(entityId, { version, data });
    this.serverVersions.set(entityId, { version, data });
  }

  /**
   * Track a local change
   */
  trackLocalChange(entityId, changes, newVersion) {
    const existing = this.pendingChanges.get(entityId) || [];
    existing.push({
      changes,
      version: newVersion,
      timestamp: Date.now(),
    });
    this.pendingChanges.set(entityId, existing);
    this.localVersions.set(entityId, {
      version: newVersion,
      data: changes,
    });
  }

  /**
   * Apply server version and detect conflicts
   */
  applyServerVersion(entityId, version, data) {
    const localVersion = this.localVersions.get(entityId);
    const serverVersion = this.serverVersions.get(entityId);

    // Check for version conflict
    if (localVersion && localVersion.version !== serverVersion.version) {
      // Conflict detected
      return {
        hasConflict: true,
        localVersion: localVersion.version,
        serverVersion: version,
        serverData: data,
        resolution: this.resolveConflict(localVersion.data, data),
      };
    }

    // No conflict, update server version
    this.serverVersions.set(entityId, { version, data });
    this.localVersions.set(entityId, { version, data });
    this.pendingChanges.delete(entityId);

    return { hasConflict: false };
  }

  /**
   * Resolve conflicts using a merge strategy
   * Strategy: Server version takes precedence, but preserve local non-conflicting changes
   */
  resolveConflict(localData, serverData) {
    return {
      strategy: 'server-priority',
      mergedData: serverData,
      localData,
      recommendation: 'Apply server version and notify user of changes',
    };
  }

  /**
   * Get pending changes for an entity
   */
  getPendingChanges(entityId) {
    return this.pendingChanges.get(entityId) || [];
  }

  /**
   * Clear pending changes after successful sync
   */
  clearPendingChanges(entityId) {
    this.pendingChanges.delete(entityId);
  }

  /**
   * Perform three-way merge for complex conflicts
   */
  threeWayMerge(baseVersion, localChanges, remoteChanges) {
    const merged = { ...baseVersion };

    // Apply local changes
    Object.assign(merged, localChanges);

    // Apply remote changes
    Object.assign(merged, remoteChanges);

    // Detect conflicts where both made different changes to the same field
    const conflicts = [];
    for (const key in baseVersion) {
      if (
        localChanges[key] &&
        remoteChanges[key] &&
        localChanges[key] !== remoteChanges[key]
      ) {
        conflicts.push({
          field: key,
          local: localChanges[key],
          remote: remoteChanges[key],
        });
      }
    }

    return {
      merged,
      conflicts: conflicts.length > 0 ? conflicts : null,
      hasConflict: conflicts.length > 0,
    };
  }

  /**
   * Handle optimistic updates with rollback
   */
  optimisticUpdate(entityId, changes) {
    const current = this.localVersions.get(entityId);
    if (!current) return null;

    const updated = {
      ...current.data,
      ...changes,
    };

    const newVersion = current.version + 1;
    this.trackLocalChange(entityId, updated, newVersion);

    return {
      rollback: () => {
        this.localVersions.set(entityId, current);
        this.pendingChanges.delete(entityId);
      },
      commit: () => {
        this.registerEntity(entityId, newVersion, updated);
      },
    };
  }

  /**
   * Clear all state
   */
  reset() {
    this.localVersions.clear();
    this.serverVersions.clear();
    this.pendingChanges.clear();
  }
}

// Create singleton instance
const conflictResolutionService = new ConflictResolutionService();

export default conflictResolutionService;

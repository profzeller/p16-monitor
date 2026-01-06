import { useEffect, useRef, useCallback } from 'react';

export function useNotifications() {
  const permissionRef = useRef(Notification.permission);
  const previousStatusRef = useRef({});

  useEffect(() => {
    if (Notification.permission === 'default') {
      Notification.requestPermission().then((permission) => {
        permissionRef.current = permission;
      });
    }
  }, []);

  const notify = useCallback((title, options = {}) => {
    if (permissionRef.current === 'granted') {
      new Notification(title, {
        icon: '/favicon.svg',
        ...options,
      });
    }
  }, []);

  const checkServerStatus = useCallback((servers) => {
    servers.forEach((serverStatus) => {
      const { server, error } = serverStatus;
      const previousStatus = previousStatusRef.current[server.id];
      const currentStatus = server.status;

      // Server went offline or unhealthy
      if (previousStatus && previousStatus !== currentStatus) {
        if (currentStatus === 'offline') {
          notify(`${server.name} is offline`, {
            body: 'Connection refused - server may be down',
            tag: `server-${server.id}-offline`,
          });
        } else if (currentStatus === 'unhealthy') {
          notify(`${server.name} is unhealthy`, {
            body: error || 'Server is not responding correctly',
            tag: `server-${server.id}-unhealthy`,
          });
        } else if (currentStatus === 'healthy' && previousStatus !== 'healthy') {
          notify(`${server.name} is back online`, {
            body: 'Server recovered',
            tag: `server-${server.id}-healthy`,
          });
        }
      }

      previousStatusRef.current[server.id] = currentStatus;
    });
  }, [notify]);

  return { notify, checkServerStatus };
}

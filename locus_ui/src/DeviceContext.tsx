import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Device } from './types';
import { fetchDevices as apiFetchDevices } from './api';

interface DeviceContextValue {
    devices: Device[];
    loading: boolean;
    error: string | null;
    refetch: () => void;
}

const DeviceContext = createContext<DeviceContextValue>({
    devices: [],
    loading: true,
    error: null,
    refetch: () => { },
});

export function DeviceProvider({ children }: { children: React.ReactNode }) {
    const [devices, setDevices] = useState<Device[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const refetch = useCallback(() => {
        setLoading(true);
        setError(null);
        apiFetchDevices()
            .then(setDevices)
            .catch((err) => setError(err.message ?? 'Failed to load devices'))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return (
        <DeviceContext.Provider value={{ devices, loading, error, refetch }}>
            {children}
        </DeviceContext.Provider>
    );
}

export function useDevices() {
    return useContext(DeviceContext);
}

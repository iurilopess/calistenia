import { createContext, useContext } from 'react';
import type { Device } from '../../domain/ports.ts';

export const DeviceContext = createContext<Device | null>(null);

export function useDevice(): Device {
  const device = useContext(DeviceContext);
  if (!device) throw new Error('useDevice fora de DeviceContext');
  return device;
}

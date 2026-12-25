export function openStudio(): Promise<{
  page<T>(run: () => Promise<T>): Promise<T>;
  shoot(name: string, options?: { width?: number; height?: number; passes?: number; variant?: string }): Promise<{ buffer: Buffer; time: unknown; errors: string[] }>;
  close(): Promise<void>;
}>;

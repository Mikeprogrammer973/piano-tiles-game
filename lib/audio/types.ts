export interface Piano {
  prepare(midis: number[]): Promise<void>;
  unlock(): Promise<void>;
  play(midi: number, volume: number): void;
  stop(): void;
  dispose(): void;
}

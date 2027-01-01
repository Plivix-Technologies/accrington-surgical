import { api } from './api.ts';

export async function loadStore() {
  const [config, catalogue] = await Promise.all([api.getPublicConfig(), api.getCatalogue()]);
  return { config, catalogue };
}

export type StoreData = Awaited<ReturnType<typeof loadStore>>;

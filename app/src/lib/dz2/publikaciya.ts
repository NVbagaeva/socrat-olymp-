import type { Dz2Kratko } from './api';

type Rezultat = { id: string; recipients: number };

/** Ответ на запись может потеряться уже после фиксации в базе. Повторять
 * публикацию нельзя. Проверяем только тот же id в списке этого учителя. */
export async function vydatSProverkoy(
  id: string,
  api: {
    dz2Publish: (id: string) => Promise<Rezultat>;
    dz2Spisok: () => Promise<Dz2Kratko[]>;
  },
  ozhidanie: () => void,
  pauza = 6000,
): Promise<Rezultat> {
  const otvet = api.dz2Publish(id);
  async function proverit() {
    let limit: ReturnType<typeof setTimeout> | undefined;
    const pozdno = new Promise<Dz2Kratko[]>((resolve) => {
      limit = setTimeout(() => resolve([]), pauza);
    });
    const list = await Promise.race([api.dz2Spisok(), pozdno]).finally(() => clearTimeout(limit));
    return list.find((d) => d.id === id && d.status === 'published');
  }

  let predel: ReturnType<typeof setTimeout> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const medlenno = new Promise<Rezultat>((resolve) => {
      timer = setTimeout(async () => {
        ozhidanie();
        const dz = await proverit().catch(() => undefined);
        if (dz) resolve({ id, recipients: dz.recipients });
      }, pauza);
    });
    const limit = new Promise<never>((_, reject) => {
      predel = setTimeout(() => reject(new Error('Timeout')), 3 * pauza);
    });
    return await Promise.race([otvet, medlenno, limit]);
  } catch (e) {
    clearTimeout(timer);
    // Ошибка может прийти и после первой проверки, когда ещё был черновик.
    ozhidanie();
    const dz = await proverit().catch(() => undefined);
    if (dz) return { id, recipients: dz.recipients };
    throw e;
  } finally {
    clearTimeout(predel);
    clearTimeout(timer);
  }
}

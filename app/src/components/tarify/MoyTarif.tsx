'use client';

/**
 * Кабинет: «Мой тариф» — какой доступ, до какого числа, откуда (свой
 * или от учителя); без тарифа — пробная неделя и ссылка на тарифы.
 * Администратору — выдача доступа по почте (перевод вручную, подарок).
 * Показывается только с флагом оплаты (PAYMENTS_ENABLED).
 */

import { useId, useState } from 'react';
import Link from 'next/link';
import { Button, Card, FieldLabel, FieldMessage, Input, Radio } from '@/components/ui';
import { useSessionUser } from '@/lib/auth/session';
import { PAYMENTS_ENABLED, PLATNYE, TARIFY_HREF, type Srok } from '@/lib/tarify/config';
import {
  dostupDeystvuet,
  nachatProbnyy,
  obnovitDostup,
  TarifError,
  useDostupNeZagruzhen,
  useMoyDostup,
  vydatDostup,
  type MoyDostup,
} from '@/lib/tarify/moyDostup';
import { MOY_TARIF as T } from '@/content/moyTarif';

export function dataDo(iso: string): string {
  /* Конец срока — начало следующих суток: показываем последний день. */
  const d = new Date(new Date(iso).getTime() - 1);
  return d.toLocaleDateString('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function nazvanie(d: MoyDostup): string {
  if (d.tarif === 'probnyy') return T.probnyy;
  if (d.tarif === 'uchenik') return PLATNYE.uchenik.nazvanie;
  return PLATNYE.repetitor.nazvanie;
}

export function MoyTarif() {
  const user = useSessionUser();
  const dostup = useMoyDostup();
  const neZagruzhen = useDostupNeZagruzhen();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (!PAYMENTS_ENABLED || user === null) return null;

  const probnyy = () => {
    setBusy(true);
    setProblem(null);
    nachatProbnyy()
      .then(() => obnovitDostup(user.id))
      .catch((e: unknown) =>
        setProblem(
          e instanceof TarifError && e.code === 'probnyy_uzhe_byl' ? T.probnyyByl : T.oshibka,
        ),
      )
      .finally(() => setBusy(false));
  };

  let telo: React.ReactNode;
  if (dostup === null && neZagruzhen) {
    /* Сервер не ответил: тариф неизвестен — не «бесплатный», купить не предлагаем. */
    telo = (
      <>
        <p className="moy-tarif__stroka" data-testid="moy-tarif-oshibka" role="status">
          {T.neZagruzhen}
        </p>
        <div className="auth-form__actions">
          <Button variant="secondary" onClick={() => void obnovitDostup(user.id)}>
            {T.povtorit}
          </Button>
        </div>
      </>
    );
  } else if (dostup === null) {
    telo = <p className="t-caption">{T.zagruzka}</p>;
  } else if (dostupDeystvuet(dostup)) {
    telo = (
      <>
        <p className="moy-tarif__stroka" data-testid="moy-tarif">
          <strong>{nazvanie(dostup)}</strong> — {T.do(dataDo(dostup.do!))}
        </p>
        {dostup.cherez === 'uchitel' ? (
          <p className="t-caption">{T.otUchitelya(dostup.uchitel ?? '')}</p>
        ) : null}
        {dostup.cherez !== 'uchitel' ? (
          <p className="t-caption">
            <Link href={TARIFY_HREF}>{dostup.tarif === 'probnyy' ? T.vybrat : T.prodlit}</Link>
          </p>
        ) : null}
      </>
    );
  } else {
    telo = (
      <>
        <p className="moy-tarif__stroka" data-testid="moy-tarif">
          {T.besplatno}
        </p>
        <div className="auth-form__actions">
          {dostup.probnyy_mozhno ? (
            <Button onClick={probnyy} loading={busy} data-testid="probnyy-nachat">
              {T.probnyyKnopka}
            </Button>
          ) : null}
          <Link className="btn btn--secondary" href={TARIFY_HREF}>
            {T.vybrat}
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <Card className="kabinet__card moy-tarif" title={T.zagolovok} data-section="tarif">
        {telo}
        {problem !== null ? <FieldMessage tone="error">{problem}</FieldMessage> : null}
      </Card>
      {dostup?.admin === true ? <VydatDostup /> : null}
    </>
  );
}

/** Администратор: выдать доступ по почте аккаунта. Тариф — по роли аккаунта. */
function VydatDostup() {
  const id = useId();
  const [email, setEmail] = useState('');
  const [srok, setSrok] = useState<Srok>('d30');
  const [busy, setBusy] = useState(false);
  const [itog, setItog] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (email.trim() === '') return;
    setBusy(true);
    setItog(null);
    vydatDostup(email.trim(), srok)
      .then((d) =>
        setItog({ ok: true, text: T.admin.vydano(email.trim(), nazvanie(d), dataDo(d.do!)) }),
      )
      .catch((e: unknown) => {
        const code = e instanceof TarifError ? e.code : '';
        setItog({
          ok: false,
          text:
            code === 'net_akkaunta'
              ? T.admin.netAkkaunta
              : code === 'net_tarifa_dlya_roli'
                ? T.admin.netTarifa
                : T.oshibka,
        });
      })
      .finally(() => setBusy(false));
  };

  return (
    <Card className="kabinet__card" title={T.admin.zagolovok} data-section="vydat-dostup">
      <p className="t-caption">{T.admin.lead}</p>
      <form className="auth-form" onSubmit={submit} noValidate>
        <div className="field">
          <FieldLabel htmlFor={`${id}-email`}>{T.admin.pochta}</FieldLabel>
          <Input
            id={`${id}-email`}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="off"
            disabled={busy}
          />
        </div>
        <fieldset className="field moy-tarif__srok">
          <legend className="field__label">{T.admin.srok}</legend>
          {(['d30', 'ege'] as const).map((s) => (
            <Radio
              key={s}
              name={`${id}-srok`}
              value={s}
              checked={srok === s}
              onChange={() => setSrok(s)}
              disabled={busy}
            >
              {T.admin.sroki[s]}
            </Radio>
          ))}
        </fieldset>
        {itog !== null ? (
          <FieldMessage tone={itog.ok ? 'success' : 'error'}>{itog.text}</FieldMessage>
        ) : null}
        <div className="auth-form__actions">
          <Button type="submit" loading={busy} data-testid="vydat-dostup">
            {T.admin.knopka}
          </Button>
        </div>
      </form>
    </Card>
  );
}

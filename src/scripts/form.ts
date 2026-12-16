/**
 * Quote-form client behavior: Turnstile loading, inline validation, submit
 * via fetch to /api/quote, success/failure states, duplicate-submit guard.
 * Server-side validation in worker/quote.ts is authoritative — this
 * layer exists for fast feedback only.
 */

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string }) => string;
      reset: (widgetId?: string) => void;
      getResponse: (widgetId?: string) => string | undefined;
    };
  }
}

const ZH = document.documentElement.lang.toLowerCase().startsWith('zh');
const MSG = ZH
  ? {
      noSpam: ' 垃圾信息防护组件无法加载。 ',
      completeCheck: ' 请先完成按钮上方的垃圾信息防护验证。 ',
      sending: '发送中…',
      network: ' 网络错误。 ',
      generic: ' 请检查填写内容后重试。 ',
      server: {
        'Request origin not allowed.': ' 请求来源不被允许。 ',
        'Invalid request.': ' 请求无效。 ',
        'Request too large.': ' 请求内容过大。 ',
        'The quote form is not fully configured yet. Please contact us by email or WhatsApp instead.': ' 报价表单暂未完成配置，请改用邮件或 WhatsApp 联系我们。 ',
        'Spam-protection check failed. Please reload the page and try again.': ' 垃圾信息验证未通过，请刷新页面后重试。 ',
        'Too many requests. Please try again later or email us directly.': ' 请求过于频繁，请稍后再试或直接发送邮件。 ',
        'Your request could not be delivered right now.': ' 您的询价暂时无法送达。 ',
      } as Record<string, string>,
    }
  : {
      noSpam: ' Spam protection could not load. ',
      completeCheck: ' Please complete the spam-protection check above the button. ',
      sending: 'Sending…',
      network: ' Network error. ',
      generic: ' ',
      server: {} as Record<string, string>,
    };

const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

function loadTurnstile(): Promise<NonNullable<Window['turnstile']>> {
  return new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SRC}"]`);
    const script = existing ?? document.createElement('script');
    if (!existing) {
      script.src = TURNSTILE_SRC;
      script.defer = true;
      document.head.append(script);
    }
    const started = Date.now();
    const poll = () => {
      if (window.turnstile) return resolve(window.turnstile);
      if (Date.now() - started > 15000) return reject(new Error('Turnstile failed to load'));
      setTimeout(poll, 120);
    };
    script.addEventListener('error', () => reject(new Error('Turnstile failed to load')));
    poll();
  });
}

function setFieldValidity(field: HTMLElement, valid: boolean): void {
  const input = field.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    'input, select, textarea'
  );
  field.classList.toggle('invalid', !valid);
  input?.setAttribute('aria-invalid', String(!valid));
  const err = field.querySelector('.error-msg');
  if (input && err?.id) {
    input.setAttribute('aria-describedby', valid ? '' : err.id);
  }
}

function validate(form: HTMLFormElement): boolean {
  let allValid = true;
  form.querySelectorAll<HTMLElement>('.field[data-required]').forEach((field) => {
    const input = field.querySelector<HTMLInputElement>('input, select, textarea');
    if (!input) return;
    let valid: boolean;
    if (input.type === 'checkbox') {
      valid = input.checked;
    } else if (input.type === 'email') {
      valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
    } else {
      valid = input.value.trim().length > 0;
    }
    setFieldValidity(field, valid);
    if (!valid) allValid = false;
  });
  return allValid;
}

function initForm(form: HTMLFormElement): void {
  const successBanner = form.querySelector<HTMLElement>('[data-success]');
  const failureBanner = form.querySelector<HTMLElement>('[data-failure]');
  const failureReason = form.querySelector<HTMLElement>('[data-failure-reason]');
  const submitBtn = form.querySelector<HTMLButtonElement>('[data-submit]');
  const startedAtInput = form.querySelector<HTMLInputElement>('[data-started-at]');
  const turnstileSlot = form.querySelector<HTMLElement>('[data-turnstile]');
  if (!submitBtn || !turnstileSlot) return;
  submitBtn.disabled = false;

  // Minimum-fill-time signal for the server's bot check.
  if (startedAtInput) startedAtInput.value = String(Date.now());

  // Pre-select product type from ?product= (category quote CTAs pass it).
  const productParam = new URLSearchParams(location.search).get('product');
  const select = form.querySelector<HTMLSelectElement>('[data-product-select]');
  if (productParam && select) {
    const option = [...select.options].find(
      (o) => o.value.toLowerCase() === productParam.toLowerCase()
    );
    if (option) select.value = option.value;
  }

  let widgetId: string | undefined;
  loadTurnstile()
    .then((ts) => {
      widgetId = ts.render(turnstileSlot, {
        sitekey: turnstileSlot.dataset.sitekey ?? '',
      });
    })
    .catch(() => {
      // Turnstile blocked/unreachable: the server will reject without a
      // token, so surface the fallback path instead of a dead submit.
      if (failureBanner && failureReason) {
        failureReason.textContent = MSG.noSpam;
        failureBanner.classList.add('show');
      }
    });

  // Clear a field's error as the user fixes it.
  form.querySelectorAll<HTMLElement>('.field[data-required]').forEach((field) => {
    field.querySelector('input, select, textarea')?.addEventListener('input', () => {
      field.classList.remove('invalid');
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    successBanner?.classList.remove('show');
    failureBanner?.classList.remove('show');

    if (!validate(form)) {
      const firstInvalid = form.querySelector<HTMLElement>(
        '.field.invalid input, .field.invalid select, .field.invalid textarea'
      );
      firstInvalid?.focus();
      return;
    }

    const token = window.turnstile?.getResponse(widgetId);
    if (!token) {
      if (failureBanner && failureReason) {
        failureReason.textContent = MSG.completeCheck;
        failureBanner.classList.add('show');
        failureBanner.focus();
      }
      return;
    }

    submitBtn.setAttribute('aria-busy', 'true');
    submitBtn.disabled = true;
    const originalLabel = submitBtn.textContent;
    submitBtn.textContent = MSG.sending;

    try {
      const data = Object.fromEntries(new FormData(form).entries());
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, turnstileToken: token }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };

      if (res.ok) {
        form.reset();
        if (startedAtInput) startedAtInput.value = String(Date.now());
        window.turnstile?.reset(widgetId);
        successBanner?.classList.add('show');
        successBanner?.focus();
      } else {
        if (failureReason) {
          failureReason.textContent = body.error ? (MSG.server[body.error] ?? (ZH ? MSG.generic : ` ${body.error} `)) : MSG.generic;
        }
        window.turnstile?.reset(widgetId);
        failureBanner?.classList.add('show');
        failureBanner?.focus();
      }
    } catch {
      if (failureReason) failureReason.textContent = MSG.network;
      failureBanner?.classList.add('show');
      failureBanner?.focus();
    } finally {
      submitBtn.removeAttribute('aria-busy');
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}

document.querySelectorAll<HTMLFormElement>('[data-quote-form]').forEach(initForm);

export {};

(() => {
  const form = document.getElementById('contact-form');
  const fields = form.querySelector('.contact-fields');
  const reportFields = document.getElementById('report-fields');
  const { kind, message, consult, email, service, setting, region, purpose } = form.elements;
  const button = form.querySelector('button');
  const status = document.getElementById('contact-status');
  const check = document.getElementById('contact-check');
  const initialKind = new URLSearchParams(location.search).get('type') === 'report' ? 'report' : 'inquiry';

  function updateFields() {
    const report = kind.value === 'report';
    reportFields.disabled = reportFields.hidden = !report;
    const canConsult = report && ['Omoi', 'Omoi School', 'Omoi Kids'].includes(service.value);
    document.getElementById('consultation').hidden = !canConsult;
    consult.disabled = !canConsult;
    if (!canConsult) consult.checked = false;
    email.required = consult.checked;
    document.getElementById('email-note').textContent = email.required
      ? '必須・掲載のご相談に使います' : '任意・返信を希望する方はご記入ください';
    document.getElementById('message-label').textContent = report ? '授業や活動での使い方' : 'お問い合わせ内容';
    message.placeholder = report
      ? 'どんな場面で、どのように使いましたか？' : 'ご質問や感想、不具合の状況などをお書きください。';
    document.getElementById('message-tip').textContent = report
      ? '利用報告は非公開です。学校・団体名、児童・生徒の氏名や回答、ルームコードは書かないでください。'
      : '個人を特定できる情報や、ゲームでの回答、ルームコードは書かないでください。';
    button.textContent = report ? '利用報告を送る' : '送信する';
  }

  function show(text, error = false) {
    status.classList.toggle('error', error);
    status.textContent = text;
  }

  // Load Turnstile only on submission. Never retry the mail request automatically.
  function verify() {
    return new Promise((resolve, reject) => {
      let widget;
      let script;
      let done = false;
      const timeout = setTimeout(() => finish(), 120000);
      function finish(token) {
        if (done) return;
        done = true;
        clearTimeout(timeout);
        if (widget !== undefined) window.turnstile.remove(widget);
        if (!window.turnstile) script?.remove();
        if (token) resolve(token);
        else reject(new Error('verification'));
      }
      function render() {
        if (done) return;
        try {
          widget = window.turnstile.render(check, {
            sitekey: form.dataset.sitekey,
            action: 'contact',
            size: check.clientWidth < 300 ? 'compact' : 'normal',
            language: 'ja',
            retry: 'never',
            callback: finish,
            'error-callback': () => { finish(); return true; },
            'expired-callback': () => finish(),
            'timeout-callback': () => finish(),
          });
        } catch {
          finish();
        }
      }
      if (window.turnstile) return render();
      script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onload = render;
      script.onerror = () => finish();
      document.head.append(script);
    });
  }

  form.addEventListener('change', updateFields);
  form.addEventListener('input', () => {
    message.setCustomValidity('');
    show('');
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    if (!message.value.trim()) {
      message.setCustomValidity('内容を入力してください。');
      message.reportValidity();
      return;
    }
    const data = { kind: kind.value, message: message.value.trim(), email: email.value.trim() };
    if (data.kind === 'report') {
      Object.assign(data, { service: service.value, setting: setting.value, consult: consult.checked });
      if (region.value) data.region = region.value;
      if (purpose.value) data.purpose = purpose.value;
    }
    fields.disabled = button.disabled = true;
    try {
      show('送信前の確認中です。');
      data.token = await verify();
      show('送信しています。');
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify(data),
      });
      if (response.status === 429) return show('送信が集中しています。1分ほど待ってからお試しください。', true);
      if (response.status === 400) return show('入力内容と返信先をご確認ください。', true);
      if (response.status === 403) return show('認証できませんでした。もう一度お試しください。', true);
      if (!response.ok || (await response.json()).ok !== true) throw new Error('delivery');
      form.reset();
      kind.value = data.kind;
      updateFields();
      show(data.kind === 'report'
        ? '利用報告を受け付けました。ご協力ありがとうございます。'
        : 'お問い合わせを受け付けました。');
    } catch (error) {
      show(error.message === 'verification'
        ? '送信前の確認ができませんでした。再度お試しいただくか、下のメールをご利用ください。'
        : '送信完了を確認できませんでした。入力内容は残っています。下のメールでもご連絡いただけます。', true);
    } finally {
      fields.disabled = button.disabled = false;
    }
  });

  kind.value = initialKind;
  updateFields();
  window.addEventListener('pageshow', updateFields);
  document.getElementById('preview-note').hidden = location.origin === 'https://viuk-light.org';
  form.hidden = false;
  document.getElementById('form-fallback').hidden = true;
})();

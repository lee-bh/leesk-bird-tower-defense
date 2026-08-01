export function showConfirmModal(opts: { title: string; body: string; confirmLabel?: string; onConfirm: () => void; onCancel?: () => void }) {
  const host = document.createElement('div');
  host.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box">
        <h3>${opts.title}</h3>
        <p>${opts.body}</p>
        <div class="modal-actions">
          <button data-action="cancel">취소</button>
          <button class="primary" data-action="confirm">${opts.confirmLabel ?? '확인'}</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(host);
  const close = () => document.body.removeChild(host);
  host.querySelector('[data-action="confirm"]')?.addEventListener('click', () => {
    close();
    opts.onConfirm();
  });
  host.querySelector('[data-action="cancel"]')?.addEventListener('click', () => {
    close();
    opts.onCancel?.();
  });
}

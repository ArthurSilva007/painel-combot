(function() {
  if (!checkAuth()) return;

  var clientId = resolveClientId();
  var testChannelId = null;

  document.addEventListener('DOMContentLoaded', function() {
    loadUserProfile().then(function() { loadChannels(); loadInstances(); });
    document.getElementById('addChannelBtn').addEventListener('click', toggleForm);
    document.getElementById('cancelAddBtn').addEventListener('click', toggleForm);
    document.getElementById('newChannelForm').addEventListener('submit', addChannel);
    document.getElementById('addInstanceBtn').addEventListener('click', function() {
      document.getElementById('newInstanceForm').classList.toggle('open');
    });
    document.getElementById('instanceForm').addEventListener('submit', createInstance);
    document.getElementById('newChannelType').addEventListener('change', updateWhatsAppFields);
    document.getElementById('loadGroupsBtn').addEventListener('click', loadGroups);
    document.getElementById('whatsappGroups').addEventListener('change', function() {
      if (this.value) document.getElementById('newChatId').value = this.value;
    });
    document.getElementById('cancelChannelTestBtn').addEventListener('click', closeChannelTest);
    document.getElementById('channelTestForm').addEventListener('submit', submitChannelTest);
    updateWhatsAppFields();
  });

  async function loadUserProfile() {
    try {
      var user = await loadUserInfo();
      if (user) {
        var name = (user.client && user.client.name) || user.username || 'Cliente';
        document.getElementById('navUserName').textContent = name; document.getElementById('navUserName').title = name;
        document.getElementById('navUserInitial').textContent = name.charAt(0).toUpperCase();
        applyAdminNav(user);
        if (user.role === 'ADMIN') await loadAdminClients();
      }
    } catch(e) {}
  }

  async function loadAdminClients() {
    var wrapper = document.getElementById('adminClientSelector');
    var selector = document.getElementById('selectedClient');
    if (!wrapper || !selector) return;
    try {
      var clients = await API.get('/api/v1/clients/active');
      selector.innerHTML = '';
      (clients || []).forEach(function(c) {
        selector.insertAdjacentHTML('beforeend', '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + '</option>');
      });
      if (clientId && clients.some(function(c) { return c.id === clientId; })) selector.value = clientId;
      else if (clients.length) { clientId = clients[0].id; selector.value = clientId; localStorage.setItem('clientId', clientId); }
      wrapper.style.display = clients.length ? '' : 'none';
      selector.addEventListener('change', function() { clientId = this.value; localStorage.setItem('clientId', clientId); loadChannels(); loadInstances(); });
    } catch (e) { wrapper.style.display = 'none'; }
  }

  async function loadChannels() {
    var container = document.getElementById('channelsList');
    if (!container || !clientId) return;
    try {
      var chs = await API.get('/api/v1/clients/' + clientId + '/channels');
      if (!chs || chs.length === 0) {
        container.innerHTML = '<div class="empty-state"><i data-lucide="radio-tower" class="icon"></i>Nenhum canal configurado</div>';
        if (window.lucide) window.lucide.createIcons();
        return;
      }
      container.innerHTML = chs.map(function(c) {
        var isWa = c.channelType === 'WHATSAPP' || c.channelType === 'BOTH';
        var isEvolution = isWa && c.whatsappProvider === 'EVOLUTION' && c.enabled;
        var icon = isWa ? 'message-circle' : 'send';
        var name = isWa ? 'WhatsApp' : 'Telegram';
        var id = c.telegramChatId || c.whatsappNumber || '-';
        var checked = c.enabled ? 'checked' : '';
        return '<div class="card channel-row">' +
          '<div class="ch-icon-wrap ' + (isWa ? 'whatsapp' : 'telegram') + '"><i data-lucide="' + icon + '" class="icon"></i></div>' +
          '<div class="ch-info">' +
          '<div class="ch-name">' + name + '</div>' +
          '<div class="ch-id">' + escapeHtml(id) + (isWa && c.whatsappInstance ? ' · ' + escapeHtml(c.whatsappInstance) : '') + '</div>' +
          '</div>' +
          '<label class="toggle"><input type="checkbox" ' + checked + ' data-channel-id="' + c.id + '"><span class="slider"></span></label>' +
          (isEvolution ? '<button type="button" class="btn btn-outline" data-test-channel-id="' + escapeHtml(c.id) + '">Testar canal</button>' : '') +
          '</div>';
      }).join('');
      if (window.lucide) window.lucide.createIcons();
      container.querySelectorAll('input[type=checkbox]').forEach(function(cb) {
        cb.addEventListener('change', function() { toggleChannel(this.getAttribute('data-channel-id'), this); });
      });
      container.querySelectorAll('[data-test-channel-id]').forEach(function(button) {
        button.addEventListener('click', function() { openChannelTest(this.getAttribute('data-test-channel-id')); });
      });
    } catch(e) {
      container.innerHTML = '<div class="empty-state is-error">Erro ao carregar canais</div>';
    }
  }

  async function loadInstances() {
    var container = document.getElementById('instancesList');
    if (!container) return;
    try {
      var qs = clientId ? '?clientId=' + encodeURIComponent(clientId) : '';
      var instances = await API.get('/api/v1/whatsapp/instances' + qs);
      var select = document.getElementById('newWhatsappInstance');
      select.innerHTML = '<option value="">Selecione uma instância</option>';
      (instances || []).forEach(function(i) {
        select.insertAdjacentHTML('beforeend', '<option value="' + escapeHtml(i.id) + '">' + escapeHtml(i.instanceName) + ' (' + escapeHtml(i.connectionStatus || 'desconhecida') + ')</option>');
      });
      if (!instances || !instances.length) {
        container.innerHTML = '<div class="empty-state">Nenhuma instância Evolution cadastrada.</div>';
        return;
      }
      container.innerHTML = instances.map(function(i) {
        return '<div class="card" style="margin-bottom:10px;">' +
          '<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;">' +
          '<div><strong>' + escapeHtml(i.instanceName) + '</strong><div class="ch-id">Status: ' + escapeHtml(i.connectionStatus || 'desconhecida') + '</div></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button class="btn btn-outline" data-instance-action="status" data-instance-id="' + escapeHtml(i.id) + '">Atualizar</button>' +
          '<button class="btn btn-outline" data-instance-action="connect" data-instance-id="' + escapeHtml(i.id) + '">QR Code</button>' +
          '<button class="btn btn-outline" data-instance-action="reconnect" data-instance-id="' + escapeHtml(i.id) + '">Reconectar</button>' +
          '<button class="btn btn-outline" data-instance-action="disconnect" data-instance-id="' + escapeHtml(i.id) + '">Desconectar</button>' +
          '</div></div><div id="qr-' + escapeHtml(i.id) + '"></div></div>';
      }).join('');
      container.querySelectorAll('[data-instance-action]').forEach(function(button) {
        button.addEventListener('click', function() { manageInstance(this.dataset.instanceAction, this.dataset.instanceId); });
      });
    } catch (e) {
      container.innerHTML = '<div class="empty-state is-error">Erro ao carregar instâncias Evolution</div>';
    }
  }

  async function createInstance(e) {
    e.preventDefault();
    var submitButton = e.submitter || document.querySelector('#instanceForm button[type="submit"]');
    if (submitButton && submitButton.disabled) return;
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.dataset.originalText = submitButton.textContent;
      submitButton.textContent = 'Criando...';
    }
    try {
      var name = document.getElementById('newInstanceName').value.trim();
      var payload = { instanceName: name || null };
      if (clientId) payload.clientId = clientId;
      var instance = await API.post('/api/v1/whatsapp/instances', payload);
      showToast('Instância criada. Escaneie o QR Code no WhatsApp.', 'success');
      document.getElementById('newInstanceForm').classList.remove('open');
      document.getElementById('instanceForm').reset();
      await loadInstances();
      showQr(instance);
    } catch (err) {
      showToast(err.message || 'Não foi possível criar a instância Evolution.', 'error');
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = submitButton.dataset.originalText || 'Criar e gerar QR Code';
        delete submitButton.dataset.originalText;
      }
    }
  }

  async function manageInstance(action, id) {
    try {
      var result;
      var query = clientId ? '?clientId=' + encodeURIComponent(clientId) : '';
      if (action === 'disconnect') result = await API.del('/api/v1/whatsapp/instances/' + id + '/disconnect' + query);
      else if (action === 'connect') result = await API.get('/api/v1/whatsapp/instances/' + id + '/connect' + query);
      else if (action === 'reconnect') result = await API.post('/api/v1/whatsapp/instances/' + id + '/reconnect' + query, {});
      else result = await API.get('/api/v1/whatsapp/instances/' + id + '/status' + query);
      if (result && result.qrCode) {
        await loadInstances();
        showQr(result);
      }
      showToast(action === 'disconnect' ? 'Instância desconectada' : 'Status atualizado', 'success');
      if (!result || !result.qrCode) await loadInstances();
    } catch (err) { showToast(err.message, 'error'); }
  }

  function showQr(instance) {
    var target = document.getElementById('qr-' + instance.id);
    if (!target || !instance.qrCode) return;
    target.innerHTML = '<div style="margin-top:12px;text-align:center;"><img alt="QR Code WhatsApp" style="max-width:260px;background:#fff;padding:8px;border-radius:8px;" src="' + escapeHtml(instance.qrCode) + '"><div class="ch-id">' + escapeHtml(instance.pairingCode || 'Escaneie no WhatsApp') + '</div></div>';
  }

  async function loadGroups() {
    var id = document.getElementById('newWhatsappInstance').value;
    if (!id) { showToast('Selecione uma instância conectada', 'warning'); return; }
    try {
      var query = clientId ? '?clientId=' + encodeURIComponent(clientId) : '';
      var groups = await API.get('/api/v1/whatsapp/instances/' + id + '/groups' + query);
      var select = document.getElementById('whatsappGroups');
      select.innerHTML = '<option value="">Selecionar grupo disponível</option>';
      (groups || []).forEach(function(g) { select.insertAdjacentHTML('beforeend', '<option value="' + escapeHtml(g.id) + '">' + escapeHtml(g.subject || g.id) + '</option>'); });
      select.style.display = '';
    } catch (err) { showToast(err.message, 'error'); }
  }

  function updateWhatsAppFields() {
    var isWhatsApp = document.getElementById('newChannelType').value !== 'TELEGRAM';
    document.getElementById('whatsappInstanceField').style.display = isWhatsApp ? '' : 'none';
    if (!isWhatsApp) document.getElementById('newWhatsappInstance').value = '';
  }

  function toggleForm() {
    var form = document.getElementById('newChannelForm');
    form.classList.toggle('open');
    if (!form.classList.contains('open')) form.querySelector('form').reset();
  }

  async function addChannel(e) {
    e.preventDefault();
    var type = document.getElementById('newChannelType').value;
    var chatId = document.getElementById('newChatId').value.trim();
    if (!chatId) { showToast('Informe o Chat ID ou Group ID', 'error'); return; }
    try {
      var payload = { channelType: type };
      if (type === 'TELEGRAM') payload.telegramChatId = chatId;
      else {
        payload.whatsappNumber = chatId;
        payload.whatsappInstanceId = document.getElementById('newWhatsappInstance').value;
        if (!payload.whatsappInstanceId) { showToast('Selecione a instância Evolution', 'error'); return; }
      }
      await API.post('/api/v1/clients/' + clientId + '/channels', payload);
      showToast('Canal adicionado!', 'success');
      toggleForm();
      loadChannels();
    } catch(err) {
      showToast(err.message, 'error');
    }
  }

  async function toggleChannel(id, checkbox) {
    try {
      var res = await API.patch('/api/v1/clients/channels/' + id + '/toggle');
      checkbox.checked = res ? res.enabled : !checkbox.checked;
      showToast(checkbox.checked ? 'Canal ativado' : 'Canal desativado', 'success');
    } catch(err) {
      checkbox.checked = !checkbox.checked;
      showToast(err.message, 'error');
    }
  }

  function openChannelTest(channelId) {
    testChannelId = channelId;
    document.getElementById('channelTestPanel').style.display = '';
    document.getElementById('channelTestResult').textContent = '';
    document.getElementById('channelTestMessage').focus();
    document.getElementById('channelTestPanel').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function closeChannelTest() {
    testChannelId = null;
    document.getElementById('channelTestPanel').style.display = 'none';
    document.getElementById('channelTestForm').reset();
  }

  async function submitChannelTest(event) {
    event.preventDefault();
    if (!testChannelId || !clientId) return;
    if (!window.confirm('Enviar uma mensagem de teste para o destinatário persistido neste canal?')) return;
    var button = document.getElementById('channelTestSubmitBtn');
    var result = document.getElementById('channelTestResult');
    if (button.disabled) return;
    button.disabled = true;
    button.dataset.originalText = button.textContent;
    button.textContent = 'Enviando...';
    result.textContent = '';
    try {
      var payload = { message: document.getElementById('channelTestMessage').value.trim() };
      var image = document.getElementById('channelTestImageUrl').value.trim();
      if (image) payload.imageUrl = image;
      var response = await API.post('/api/v1/channels/' + encodeURIComponent(testChannelId) + '/test?clientId=' + encodeURIComponent(clientId), payload);
      var status = response && response.status ? ' Status: ' + response.status + '.' : '';
      var providerStatus = response && response.providerStatus ? ' Código do provedor: ' + response.providerStatus + '.' : '';
      var delivery = response && response.deliveryConfirmed
        ? ' Entrega confirmada pelo webhook.'
        : ' A entrega ainda não foi confirmada pelo webhook.';
      result.textContent = response && response.accepted
        ? 'Mensagem aceita pela Evolution.' + delivery + status + providerStatus + (response.externalMessageId ? ' ID externo: ' + response.externalMessageId : '')
        : 'Mensagem não aceita pelo provedor.' + status + providerStatus;
      result.className = response && response.accepted ? 'muted' : 'muted is-error';
    } catch (err) {
      result.textContent = err.message || 'Não foi possível testar o canal.';
      result.className = 'muted is-error';
    } finally {
      button.disabled = false;
      button.textContent = button.dataset.originalText || 'Testar canal';
      delete button.dataset.originalText;
    }
  }
})();

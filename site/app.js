'use strict';

const byId = (id) => document.getElementById(id);
let incident = false;
let deployments = 0;
const initialEvents = byId('events').innerHTML;

function announce(message) {
  byId('announcement').textContent = message;
}

function logEvent(title, detail) {
  const item = document.createElement('li');
  const dot = document.createElement('span');
  dot.className = 'event-dot';
  const body = document.createElement('div');
  const heading = document.createElement('strong');
  heading.textContent = title;
  const description = document.createElement('p');
  description.textContent = detail;
  const time = document.createElement('span');
  time.className = 'event-time';
  time.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  body.append(heading, description);
  item.append(dot, body, time);
  byId('events').prepend(item);
  while (byId('events').children.length > 6) byId('events').lastElementChild.remove();
  announce(`${title}. ${detail}`);
}

function renderIncident() {
  byId('incident').setAttribute('aria-pressed', String(incident));
  byId('incident').textContent = incident ? 'Resolve demo incident' : 'Simulate incident';
  byId('hero-state').textContent = incident ? 'DEMO INCIDENT IN PROGRESS' : 'DEMO PACK HEALTHY';
  byId('hero-title').innerHTML = incident ? 'Someone ate<br>the config.' : 'All systems.<br>Good dogs.';
  byId('hero-description').textContent = incident
    ? 'Kibble delivery is a little ruff. This is a simulated incident; your actual infrastructure is untouched.'
    : 'The pack is fed, the builds are green, and nothing is chewing through the cables.';
  byId('healthy-count').textContent = incident ? '3' : '4';
  byId('healthy-caption').textContent = incident ? '1 mock service needs a treat' : 'The whole pack is up';
  byId('kibble-status').textContent = incident ? 'Degraded' : 'Healthy';
  byId('kibble-status').className = `badge ${incident ? 'degraded' : 'healthy'}`;
  byId('kibble-latency').textContent = incident ? '640 ms' : '42 ms';
}

byId('incident').addEventListener('click', () => {
  incident = !incident;
  renderIncident();
  logEvent(incident ? 'Demo incident: kibble-api' : 'Demo incident resolved',
    incident ? 'Simulated latency increased. No infrastructure changed.' : 'The mock service is healthy again. Good dog.');
});

byId('deploy').addEventListener('click', () => {
  deployments += 1;
  byId('deploy-count').textContent = String(deployments);
  logEvent(`Demo deploy #${deployments} fetched`, 'Simulation complete. No image built or workload deployed.');
});

byId('reset').addEventListener('click', () => {
  incident = false;
  deployments = 0;
  renderIncident();
  byId('deploy-count').textContent = '0';
  byId('events').innerHTML = initialEvents;
  announce('Demo reset. Four mock services healthy and zero session deployments.');
});

byId('probe').addEventListener('click', async () => {
  const button = byId('probe');
  button.disabled = true;
  byId('probe-code').textContent = 'Checking…';
  byId('probe-result').textContent = 'Requesting this app’s health endpoint…';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    if (!['http:', 'https:'].includes(location.protocol)) throw new Error('serve');
    // Relative path also works if an ingress strips an application path prefix.
    const response = await fetch(new URL('healthz', document.baseURI), {
      cache: 'no-store', signal: controller.signal, redirect: 'error'
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result = await response.json();
    if (result.status !== 'ok' || result.service !== 'dog-food') throw new Error('Unexpected response');
    byId('probe-code').textContent = `HTTP ${response.status} · OK`;
    byId('probe-result').textContent = `Web server responded at ${new Date().toLocaleTimeString()}. This verifies this app’s endpoint only; service cards remain simulated.`;
  } catch (error) {
    byId('probe-code').textContent = 'Check failed';
    byId('probe-result').textContent = error.message === 'serve'
      ? 'Run the Docker container to check /healthz. Opening the HTML file directly only previews the demo.'
      : error.name === 'AbortError'
        ? 'The check timed out after 5 seconds. Try again or check the container and route.'
        : 'No valid dog-food health response. Check the container, port mapping, or ingress route.';
  } finally {
    clearTimeout(timeout);
    button.disabled = false;
  }
});

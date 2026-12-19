const form = document.querySelector('#chat-form');
const input = document.querySelector('#question-input');
const sendButton = document.querySelector('#send-button');
const characterCount = document.querySelector('#character-count');
const messageList = document.querySelector('#message-list');
const conversation = document.querySelector('.conversation');
const suggestions = document.querySelector('#suggestions');
const clearButton = document.querySelector('#clear-chat');
const initialWelcome = messageList.innerHTML;

function addMessage({ role, text, abstained = false, pending = false, error = false, sources = [] }) {
  const article = document.createElement('article');
  article.className = `message ${role === 'user' ? 'user-message' : 'assistant-message'}`;

  const avatar = document.createElement('div');
  avatar.className = `avatar ${role === 'user' ? 'user-avatar' : 'assistant-avatar'}`;
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = role === 'user' ? 'Y' : 'K';

  const body = document.createElement('div');
  body.className = 'message-body';

  const meta = document.createElement('div');
  meta.className = 'message-meta';
  const sender = document.createElement('strong');
  sender.textContent = role === 'user' ? 'You' : 'Knowledge assistant';
  const time = document.createElement('span');
  time.textContent = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date());
  meta.append(sender, time);

  const card = document.createElement('div');
  card.className = 'message-card';
  if (pending) {
    const indicator = document.createElement('span');
    indicator.className = 'typing-indicator';
    indicator.setAttribute('aria-label', 'Assistant is thinking');
    indicator.innerHTML = '<i></i><i></i><i></i>';
    card.append(indicator);
  } else {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    card.append(paragraph);
  }

  if (role === 'assistant' && !pending) {
    const label = document.createElement('span');
    label.className = `answer-label${abstained ? ' abstained' : ''}`;
    label.textContent = error ? 'Could not complete this answer' : abstained ? 'Not found in the knowledge base' : 'Answered from the knowledge base';
    card.append(label);

    if (!error && sources.length) {
      const sourceSection = document.createElement('div');
      sourceSection.className = 'answer-sources';
      const sourceHeading = document.createElement('span');
      sourceHeading.className = 'sources-heading';
      sourceHeading.textContent = 'Knowledge base sections';
      const sourceList = document.createElement('ul');
      sourceList.className = 'source-list';

      for (const source of sources) {
        const item = document.createElement('li');
        const sectionName = document.createElement('span');
        sectionName.className = 'source-section';
        sectionName.textContent = source.section;
        const filename = document.createElement('span');
        filename.className = 'source-filename';
        filename.textContent = source.filename;
        item.append(sectionName, filename);
        sourceList.append(item);
      }

      sourceSection.append(sourceHeading, sourceList);
      card.append(sourceSection);
    }
  }

  body.append(meta, card);
  article.append(avatar, body);
  messageList.append(article);
  conversation.scrollTo({ top: conversation.scrollHeight, behavior: 'smooth' });
  return article;
}

function updateInputState() {
  characterCount.textContent = `${input.value.length} / 1000`;
  input.style.height = 'auto';
  input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
}

async function askQuestion(question) {
  const cleanQuestion = question.trim();
  if (!cleanQuestion || sendButton.disabled) return;

  addMessage({ role: 'user', text: cleanQuestion });
  const pendingMessage = addMessage({ role: 'assistant', pending: true });
  suggestions.hidden = true;
  input.value = '';
  updateInputState();
  sendButton.disabled = true;
  input.disabled = true;

  try {
    const response = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: cleanQuestion }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || 'The request could not be completed. Please try again.');

    addMessage({ role: 'assistant', text: result.answer, abstained: result.abstained, sources: result.sources ?? [] });
    pendingMessage.remove();
  } catch (error) {
    pendingMessage.remove();
    addMessage({ role: 'assistant', text: error.message || 'The assistant is unavailable. Please try again.', error: true });
  } finally {
    sendButton.disabled = false;
    input.disabled = false;
    input.focus();
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  askQuestion(input.value);
});

input.addEventListener('input', updateInputState);
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

document.querySelectorAll('.suggestion-chip').forEach((button) => {
  button.addEventListener('click', () => askQuestion(button.dataset.question ?? ''));
});

clearButton.addEventListener('click', () => {
  messageList.innerHTML = initialWelcome;
  suggestions.hidden = false;
  input.value = '';
  updateInputState();
  input.focus();
});

updateInputState();

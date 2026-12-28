// Paste the web app address from Google Apps Script between the quotes. It ends in /exec.
export const API = 'https://script.google.com/macros/s/AKfycbxUKB8trc15e_HkZPDWKHAgDUAHdZsPbA2MCnsMw90oEpE4eQvWaQLCw495bAqkPD6YFA/exec';
// The site key from Cloudflare Turnstile. This one is meant to be public. The secret key never goes here.
export const SITEKEY = '0x4AAAAAAHFApxMTLY42jQbB';
export const MODELS = ['ChatGPT', 'Claude', 'Copilot', 'DeepSeek', 'Gemini', 'Grok', 'Meta AI', 'Mistral', 'Perplexity', 'Qwen', 'Sarvam', 'Other'];
// Used when a version’s own thinking levels aren’t known.
export const LEVELS = ['Off', 'Low', 'Medium', 'High', 'Extra high', 'Max'];
export const KINDS = ['Something is wrong', 'Private information', 'Reply from a company', 'Legal notice', 'Accessibility problem'];
// Each kind of task, with ready-made descriptions people can tap and edit.
export const TASKS = {
  'Summarising a document': ['Summary of a contract or agreement', 'Summary of a report', 'Summary of a research paper', 'Summary of meeting notes', 'Key points from a policy or government notice', 'Summary of a long email thread'],
  'Writing or editing': ['An email or letter', 'A report or proposal', 'A CV or job application', 'A social media post', 'A presentation', 'Website or marketing text'],
  'Research or fact-finding': ['Background facts for a report', 'Comparing products or services', 'Finding sources', 'Checking a rule or requirement', 'Market or competitor information', 'Explaining a topic I’m studying'],
  'Code': ['Fixing a bug', 'A small script', 'A feature for an app', 'Tests for existing code', 'A database query', 'Reviewing code before release'],
  'Data or spreadsheets': ['A spreadsheet formula', 'Cleaning up a list', 'Analysing survey results', 'A budget or forecast', 'Totals or figures for a report', 'A chart for a presentation'],
  'Advice for a decision': ['Choosing between options', 'Weighing up a purchase', 'Preparing for a conversation', 'Choosing a supplier or tool', 'A career or study choice', 'Understanding a money question'],
  'Planning': ['A trip plan', 'A project plan', 'A study plan', 'An event', 'A lesson or training session', 'A weekly schedule'],
  'Translation': ['Translating an email', 'Translating a document', 'Translating a message to a customer', 'Understanding a form or notice', 'Translating website text'],
  'Something else': ['A reply to a customer', 'Instructions for a task', 'Practice for an interview or exam', 'Ideas for a project'],
};
// Shown before a kind of task is chosen. Tapping one also picks its task.
export const COMMON = [['Summary of a report', 'Summarising a document'], ['An email or letter', 'Writing or editing'], ['Background facts for a report', 'Research or fact-finding'], ['Fixing a bug', 'Code'], ['A spreadsheet formula', 'Data or spreadsheets'], ['Choosing between options', 'Advice for a decision'], ['A project plan', 'Planning'], ['Translating a document', 'Translation']];

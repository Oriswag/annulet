// Turns a typed sentence into tasks, with the same kind of simple rules as the app. Nothing leaves the page.
(function (out) {
  const DAYS = 'monday|tuesday|wednesday|thursday|friday|saturday|sunday';
  const VERB = 'call|text|email|buy|read|finish|write|send|clean|book|pay|get|do|go|water|practise|practice|study|fix|pick|wash|check|start|make|reply|message|print|return|plan|walk|cook|ask|tell|order|review|prepare|submit|gym';
  const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  const big = s => s.charAt(0).toUpperCase() + s.slice(1);
  function one(text) {
    let s = ' ' + text.trim() + ' ', day = '', time = '', len = '';
    const take = (re, fn) => { const m = s.match(re); if (m) { fn(m); s = s.replace(m[0], ' '); } return !!m; };
    s = s.replace(/\s(please|remind me to|i (?:have|need) to|i must|i want to|don['’]t forget to|remember to)\s/gi, ' ');
    take(/\s(?:for )?(?:half an hour|(?:a )?half hour)(?=\s)/i, () => len = '30 min') || take(/\s(?:for )?an hour(?=\s)/i, () => len = '1 h') || take(/\s(?:for )?(\d{1,3}) ?(min|mins|minutes|h|hours?)(?=\s)/i, m => len = m[1] + (/^h/i.test(m[2]) ? ' h' : ' min'));
    take(/\s(?:by |on |this |next )?(tonight)(?=\s)/i, () => day = 'Tonight') || take(new RegExp(`\\s(?:by |on |this |next )?(today|tomorrow|${DAYS})(?=\\s)`, 'i'), m => day = big(m[1].toLowerCase()));
    take(new RegExp(`\\sat (\\d{1,2}|${Object.keys(NUM).join('|')})(?::(\\d\\d))? ?(am|pm)?(?=\\s)`, 'i'), m => {
      let h = NUM[m[1].toLowerCase()] || +m[1]; if (h > 23) return;
      const pm = m[3] ? /pm/i.test(m[3]) : h > 12 || h === 12 || h < 8 || day === 'Tonight';
      time = `${h > 12 ? h - 12 : h || 12}:${m[2] || '00'} ${pm ? 'PM' : 'AM'}`;
    });
    s = s.replace(/\s+/g, ' ').replace(/^[\s,.]+|[\s,.!]+$/g, '');
    if (time && !day) day = 'Today';
    return s && { name: big(s), when: [day, time, len].filter(Boolean).join(', ') };
  }
  out.sayToTasks = text => text.split(new RegExp(`\\s*[,;.]\\s+(?:and |then )?|\\s+(?:and then|and|then)\\s+(?=(?:${VERB})\\b)`, 'i')).map(t => one(t || '')).filter(Boolean).slice(0, 3);
})(typeof window === 'undefined' ? module.exports : window);

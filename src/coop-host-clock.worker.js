// One outstanding wake at a time: a suspended tab cannot accumulate timer messages.
self.onmessage = ({ data }) => {
  if (data === 'next') setTimeout(() => self.postMessage('tick'), 50);
};

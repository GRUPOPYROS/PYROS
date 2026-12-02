import { samplePair, type SampleRequest } from './model';
self.onmessage = ({data}: MessageEvent<SampleRequest>) => {
  const pair = samplePair(data.conditions, data.left, data.right, data.tick);
  postMessage(pair);
};

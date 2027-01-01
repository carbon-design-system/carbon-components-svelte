/** A settings file, and what a release and a person made of it. */
export const base = `service: payment-search
owner: search
image: registry.meridian.example/payment-search:2.3.7
replicas: 3
region: eu-de

annotations:
  deploy/window: "22:00-04:00"
  deploy/legacy-agent: "true"
  deploy/legacy-port: "9102"

http:
  port: 8080
  timeout: 60s
  maxBody: 2Mi
  headers:
    - x-request-id
    - x-bank-id

retry:
  attempts: 3
  wait: 200ms

resources:
  cpu: 500m
  memory: 512Mi
  storage: 2Gi

health:
  path: /healthz
  every: 10s

logs:
  level: info
  keep: 30d
  sample: 1.0

database:
  url: secret://payment-search/db
  pool: 20
  idle: 5m
  readOnly: true
`;

const put = (...changes: [from: string, to: string][]) => {
  let text = base;
  for (const [from, to] of changes) {
    if (!text.includes(from)) throw new Error(`Not in the text: ${from}`);
    text = text.replace(from, to);
  }
  return text;
};

export const current = put(
  ["search:2.3.7", "search:2.4.0"],
  ['  deploy/legacy-agent: "true"\n  deploy/legacy-port: "9102"\n', ""],
  ["timeout: 60s", "timeout: 30s"],
  ["attempts: 3\n  wait: 200ms", "attempts: 5\n  wait: 100ms"],
  ["cpu: 500m\n  memory: 512Mi", "cpu: 750m\n  memory: 768Mi"],
);

export const incoming = put(
  ["timeout: 60s", "timeout: 45s"],
  ["retry:\n  attempts: 3\n  wait: 200ms\n\n", ""],
  ["memory: 512Mi", "memory: 1Gi"],
  ["  every: 10s\n", "  every: 10s\n  ready: /ready\n"],
  ["pool: 20", "pool: 40"],
);

/** Nobody changed the same lines. */
export const calm = {
  current: put(["pool: 20", "pool: 25"], ["level: info", "level: warn"]),
  incoming: put(["replicas: 3", "replicas: 5"]),
};

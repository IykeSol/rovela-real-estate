# n8n on Vercel's Container Runtime. Same version as the local n8n.
FROM n8nio/n8n:2.50.23

USER root
COPY limit-open-files.js /tmp/limit-open-files.js
RUN node /tmp/limit-open-files.js && rm /tmp/limit-open-files.js
USER node

COPY start.sh prepare-db.js /

# Run through sh, so the file needs no execute permission (it is edited on Windows).
ENTRYPOINT ["tini", "--", "/bin/sh", "/start.sh"]

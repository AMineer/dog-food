# syntax=docker/dockerfile:1
FROM nginx:stable-alpine

# Replace the image's default config and bypass its root-oriented entrypoint.
COPY nginx.conf /etc/nginx/nginx.conf
COPY site/ /usr/share/nginx/html/

USER 10001:10001
EXPOSE 8080
STOPSIGNAL SIGQUIT
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
ENTRYPOINT []
CMD ["nginx", "-g", "daemon off;"]

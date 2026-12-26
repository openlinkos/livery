# The built site behind nginx, on port 8080, as a user without rights. Build the site first.
FROM nginxinc/nginx-unprivileged:1.31.7-alpine
COPY server/nginx.conf /etc/nginx/conf.d/default.conf
COPY dist /usr/share/nginx/html

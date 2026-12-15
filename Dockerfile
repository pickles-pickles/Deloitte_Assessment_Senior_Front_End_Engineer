FROM node:22-alpine AS build
WORKDIR /workspace
COPY agent-workspace/package*.json ./
RUN npm ci
COPY agent-workspace/ ./
RUN npm run build -- --configuration production

FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/dist/agent-workspace/browser /usr/share/nginx/html
EXPOSE 80
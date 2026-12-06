# dog-food · KibbleOps

A small, playful dogfooding app for the Talos lab golden path. Drop the files in this folder into your `dog-food` repository, replacing the starter `site/` and Dockerfile and adding `nginx.conf`.

The dashboard has a canine mascot, responsive layouts, four mock services, sample environment metadata, a simulated deployment button, an incident toggle, and a session activity log. Service data is explicitly labeled **demo**. No Kubernetes, monitoring, deployment, or external API connection is made. Reloading resets the simulation; nothing is stored.

## Build and run

Run these commands from this folder with Docker running:

```sh
docker build -t dog-food:local .
docker run --rm -d --name dog-food \
  -p 127.0.0.1:8080:8080 \
  --read-only \
  --tmpfs /tmp:rw,noexec,nosuid,size=16m \
  --cap-drop=ALL \
  --security-opt=no-new-privileges \
  dog-food:local
```

Open http://localhost:8080. The published port is restricted to your machine; use `-p 8080:8080` instead if you deliberately want network access.

```sh
curl -fsS http://localhost:8080/healthz
# {"status":"ok","service":"dog-food"}

docker inspect --format '{{.State.Health.Status}}' dog-food
docker logs dog-food
docker stop dog-food
```

Docker health status initially reports `starting`; checks run every 30 seconds. The dashboard's **Check container health** button makes a real HTTP request to this endpoint. It verifies the app's web server only. It does not validate the Talos cluster or the fictional services.

## Files

```text
Dockerfile           Container image; runtime UID/GID 10001:10001
nginx.conf           Port 8080, health endpoint, headers, stdout/stderr logs
.dockerignore        Includes only required build inputs
site/index.html      Dashboard and editable sample metadata
site/style.css       Responsive styling; system fonts
site/app.js          Browser-only demo interactions and real HTTP check
site/paw.svg         Local vector icon
```

The app has no package manager, build step, CDN, remote fonts, analytics, or third-party scripts. The image uses the official `nginx:stable-alpine` base. Building initially requires access to Docker Hub; running has no external network dependency. For repeatable builds, replace the base tag with a version and/or digest approved for your lab. The app itself is static; Nginx serves it as a non-root user. Its only required writable location is `/tmp`, including when the root filesystem is read-only.

## Your Talos golden path

Keep your existing deployment pipeline. Point the Kubernetes Service `targetPort` at `8080`. Use HTTP `GET /healthz` on port `8080` for readiness and liveness probes: Kubernetes does not use the Dockerfile's `HEALTHCHECK` automatically.

Suggested workload settings (merge into your existing Deployment, adjusting names and existing configuration):

```yaml
spec:
  template:
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        runAsGroup: 10001
        fsGroup: 10001
      containers:
        - name: dog-food
          image: YOUR_REGISTRY/dog-food:YOUR_TAG
          ports:
            - name: http
              containerPort: 8080
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: [ALL]
            seccompProfile:
              type: RuntimeDefault
          readinessProbe:
            httpGet:
              path: /healthz
              port: http
            periodSeconds: 5
          livenessProbe:
            httpGet:
              path: /healthz
              port: http
            initialDelaySeconds: 5
            periodSeconds: 10
          resources:
            requests:
              cpu: 10m
              memory: 16Mi
            limits:
              cpu: 100m
              memory: 64Mi
          volumeMounts:
            - name: tmp
              mountPath: /tmp
      volumes:
        - name: tmp
          emptyDir:
            sizeLimit: 16Mi
```

The resource values are small-lab starting points, not measured capacity guarantees. Serve at the domain root by default. For a subpath, route its trailing-slash URL and strip the prefix before forwarding to Nginx; relative asset and health URLs then stay under that prefix.

## Customize

- Change the sample environment and release details directly in `site/index.html`. They remain explicitly marked demo; this version does not inject environment variables or detect cluster metadata.
- Edit colors in `site/style.css` and behavior in `site/app.js`.
- Opening `site/index.html` directly previews the static dashboard; the health check requires the container.
- All simulated deployments and incidents affect only the current page. The reset button resets the demo; the separate real health-check result stays visible.

Reference: [official Nginx image](https://hub.docker.com/_/nginx), [Nginx non-root configuration notes](https://github.com/nginx/docker-nginx-unprivileged/blob/main/README.md).

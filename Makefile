SHELL := /bin/bash

PORT ?= 8787
NGROK_FLAGS ?=

TMP_DIR := .tmp
SERVER_PID := $(TMP_DIR)/pokechess-server.pid
NGROK_PID := $(TMP_DIR)/pokechess-ngrok.pid
TAIL_PID := $(TMP_DIR)/pokechess-tail.pid
SERVER_LOG := $(TMP_DIR)/pokechess-server.log
NGROK_LOG := $(TMP_DIR)/pokechess-ngrok.log
NGROK_URL := $(TMP_DIR)/pokechess-ngrok-url

.PHONY: help online online-stop online-url online-logs check-ngrok

help:
	@printf "%s\n" \
		"Pokechess online desde tu Mac" \
		"" \
		"  make online              Build + server + ngrok en un solo comando" \
		"  make online-stop         Para server/ngrok lanzados por make" \
		"  make online-url          Muestra la ultima URL publica de ngrok" \
		"  make online-logs         Sigue logs del server y ngrok" \
		"" \
		"Opciones:" \
		"  make online PORT=8787" \
		"  make online NGROK_FLAGS=\"--domain=tu-dominio.ngrok-free.app\""

check-ngrok:
	@command -v ngrok >/dev/null || { \
		echo "No encuentro ngrok en PATH."; \
		echo "Instalalo y autenticalo una vez:"; \
		echo "  brew install ngrok/ngrok/ngrok"; \
		echo "  ngrok config add-authtoken TU_TOKEN"; \
		exit 1; \
	}

online: check-ngrok
	@set -euo pipefail; \
	mkdir -p "$(TMP_DIR)"; \
	stop_pids() { \
		for pid_file in "$(TAIL_PID)" "$(NGROK_PID)" "$(SERVER_PID)"; do \
			if [[ -f "$$pid_file" ]]; then \
				pid=$$(cat "$$pid_file"); \
				if [[ -n "$$pid" ]] && kill -0 "$$pid" >/dev/null 2>&1; then kill "$$pid" >/dev/null 2>&1 || true; fi; \
				rm -f "$$pid_file"; \
			fi; \
		done; \
	}; \
	stop_pids; \
	cleanup() { stop_pids; }; \
	trap cleanup INT TERM EXIT; \
	echo "==> Build de Pokechess"; \
	npm run build; \
	echo "==> Arrancando Pokechess + API en http://127.0.0.1:$(PORT)"; \
	PORT="$(PORT)" POKECHESS_SERVE_CLIENT=1 npm run server >"$(SERVER_LOG)" 2>&1 & \
	echo $$! >"$(SERVER_PID)"; \
	for _ in $$(seq 1 80); do \
		if curl -fsS "http://127.0.0.1:$(PORT)/health" >/dev/null 2>&1; then break; fi; \
		sleep 0.15; \
	done; \
	curl -fsS "http://127.0.0.1:$(PORT)/health" >/dev/null || { \
		echo "El server no arranco. Logs:"; \
		tail -80 "$(SERVER_LOG)" || true; \
		exit 1; \
	}; \
	echo "==> Abriendo tunel ngrok hacia http://127.0.0.1:$(PORT)"; \
	ngrok http --log=stdout --log-format=json $(NGROK_FLAGS) "http://127.0.0.1:$(PORT)" >"$(NGROK_LOG)" 2>&1 & \
	echo $$! >"$(NGROK_PID)"; \
	public_url=""; \
	for _ in $$(seq 1 100); do \
		public_url=$$(curl -fsS "http://127.0.0.1:4040/api/tunnels" 2>/dev/null | node -e 'let s=""; process.stdin.on("data", c => s += c); process.stdin.on("end", () => { try { const j = JSON.parse(s); const t = (j.tunnels || []).find((x) => x.proto === "https") || (j.tunnels || [])[0]; if (t) process.stdout.write(t.public_url); } catch {} });' || true); \
		if [[ -n "$$public_url" ]]; then break; fi; \
		sleep 0.2; \
	done; \
	if [[ -z "$$public_url" ]]; then \
		echo "No pude obtener la URL publica de ngrok. Logs:"; \
		tail -120 "$(NGROK_LOG)" || true; \
		exit 1; \
	fi; \
	printf "%s\n" "$$public_url" >"$(NGROK_URL)"; \
	printf "\n%s\n" "ONLINE READY"; \
	printf "%s\n" "Abre y comparte esta URL:"; \
	printf "  %s\n\n" "$$public_url"; \
	printf "%s\n" "Dentro del juego, en RANKED ROOM, deja el campo Servidor con esa misma URL."; \
	printf "%s\n" "Para cerrar todo: Ctrl+C o make online-stop"; \
	printf "%s\n\n" "Logs en $(SERVER_LOG) y $(NGROK_LOG)"; \
	tail -f "$(SERVER_LOG)" "$(NGROK_LOG)" & \
	echo $$! >"$(TAIL_PID)"; \
	wait $$(cat "$(SERVER_PID)") $$(cat "$(NGROK_PID)") || true

online-stop:
	@for pid_file in "$(TAIL_PID)" "$(NGROK_PID)" "$(SERVER_PID)"; do \
		if [[ -f "$$pid_file" ]]; then \
			pid=$$(cat "$$pid_file"); \
			if [[ -n "$$pid" ]] && kill -0 "$$pid" >/dev/null 2>&1; then \
				kill "$$pid" >/dev/null 2>&1 || true; \
			fi; \
			rm -f "$$pid_file"; \
		fi; \
	done

online-url:
	@if [[ -f "$(NGROK_URL)" ]]; then cat "$(NGROK_URL)"; else echo "Todavia no hay URL. Ejecuta: make online"; fi

online-logs:
	@mkdir -p "$(TMP_DIR)"
	@touch "$(SERVER_LOG)" "$(NGROK_LOG)"
	@tail -f "$(SERVER_LOG)" "$(NGROK_LOG)"

.PHONY: all start stop deploy

all: start

start: volumes
	docker compose pull --quiet
	docker compose up \
		--quiet-pull \
		--force-recreate \
		--remove-orphans \
		--detach

stop:
	docker compose down
	
deploy:
	rsync -vzhr --delete --delete-excluded --exclude='/.git' ./htdocs/ dh_duxzsw@concierge.ryan953.com:~/concierge.ryan953.com

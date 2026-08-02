SFTP_HOST = tools.ryan953.com
PUBLIC_DIR = public

.PHONY: deploy deploy-htdocs deploy-concierge

deploy: deploy-public deploy-concierge

deploy-public:
	rsync -vzhr --delete --delete-excluded --exclude='/.git' ./public/ dh_duxzsw@tools.ryan953.com:~/tools.ryan953.com

deploy-concierge:
	$(MAKE) -C concierge/*

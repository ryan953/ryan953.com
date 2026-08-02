SFTP_HOST = tools.ryan953.com
PUBLIC_DIR = public

.PHONY: deploy

deploy:
	printf 'put -r $(PUBLIC_DIR)/.\n' | sftp $(SFTP_HOST)

-- Apply to an existing database as well as fresh installs. Historical migrations stay unchanged.
-- Only wish bodies change; contact messages and report reasons retain their existing rules.
alter table private.ideas drop constraint ideas_body_check;
alter table private.ideas add constraint ideas_body_check check(char_length(body) between 5 and 1000);

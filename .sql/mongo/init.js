db = db.getSiblingDB('admin');
const result = db.createUser({
	user: 'stayapp_local',
	pwd: 'testing123',
	roles: [
		{ role: 'userAdminAnyDatabase', db: 'admin' },
		{ role: 'readWriteAnyDatabase', db: 'admin' },
	],
});

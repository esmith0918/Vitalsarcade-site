const test=require('node:test'),assert=require('node:assert/strict');
const Share=require('../assets/arcade/share-links.js');

test('study resources share their public page without answers or results',()=>{
 const p=Share.create({type:'resource',title:'Study Hub',url:'/study/?topic=med-surg&score=12#session'});
 assert.equal(p.url,'https://vitalsarcade.com/study/');assert.ok(p.text.startsWith('Explore Study Hub'));
 for(const channel of ['facebook','twitter','whatsapp','email'])assert.equal(decodeURIComponent(p[channel]).includes('score='),false);
});
test('site sharing uses the canonical public home',()=>{const p=Share.create();assert.equal(p.url,'https://vitalsarcade.com/');assert.equal(p.name,'Vitals Arcade');});
test('all seven games have stable direct share targets',()=>{
 for(const path of ['#play','muscle-quest-beta/','pharma-force-beta/','labs/pharma-blocks/','labs/pharma-crush/v1.0/','ph-rush-beta/','ion-squad/'])assert.equal(Share.create({title:'A game',url:path}).url,new URL(path,Share.HOME).href);
});
test('private and preview parameters never enter the shared links',()=>{
 const p=Share.create({title:'A game',url:'labs/pharma-crush/v1.0/?token=secret&novalab=preview&v=old#private'});
 assert.equal(p.url,'https://vitalsarcade.com/labs/pharma-crush/v1.0/');
 for(const channel of ['facebook','twitter','whatsapp','email'])assert.equal(decodeURIComponent(p[channel]).includes('secret'),false);
});
test('external, insecure and executable destinations are rejected',()=>{
 for(const url of ['javascript:alert(1)','data:text/plain,secret','https://evil.example/game','http://vitalsarcade.com/','//evil.example','https://private@vitalsarcade.com/game'])assert.equal(Share.publicUrl(url),Share.HOME);
});
test('titles and Unicode stay inside their encoded fields',()=>{
 const title='Sal & Kay: Na⁺ / K⁺? #1',p=Share.create({title,url:'ion-squad/'});
 assert.equal(new URL(p.facebook).searchParams.get('u'),p.url);
 assert.equal(new URL(p.twitter).searchParams.get('url'),p.url);
 assert.ok(new URL(p.twitter).searchParams.get('text').includes(title));
 assert.ok(new URL(p.whatsapp).searchParams.get('text').endsWith(p.url));
 assert.equal(new URL(p.email).searchParams.get('subject'),title+' | Vitals Arcade');
 assert.ok(new URL(p.email).searchParams.get('body').endsWith(p.url));
});
test('email subjects cannot add extra headers',()=>{
 const p=Share.create({title:'Hi\r\nBcc: person@example.com',url:'#play'});
 assert.equal(new URL(p.email).searchParams.get('subject').includes('\n'),false);
 assert.equal(new URL(p.email).searchParams.has('bcc'),false);
});

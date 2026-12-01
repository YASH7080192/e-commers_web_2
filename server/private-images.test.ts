import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePrivateImageReference,privateImageMime} from './private-images.js';
test('private storage references accept only generated local or GridFS image IDs',()=>{assert.deepEqual(parsePrivateImageReference('gridfs:0123456789abcdef01234567.png'),{storage:'gridfs',id:'0123456789abcdef01234567',extension:'.png'});assert.deepEqual(parsePrivateImageReference('aa-bb-1234.webp'),{storage:'local',name:'aa-bb-1234.webp'});for(const value of ['../../secret.png','gridfs:1234.png','gridfs:0123456789abcdef01234567.svg','https://example.com/photo.jpg'])assert.equal(parsePrivateImageReference(value),null)});
test('private images use the expected image content type',()=>{assert.equal(privateImageMime('gridfs:0123456789abcdef01234567.png'),'image/png');assert.equal(privateImageMime('abc-123.webp'),'image/webp');assert.equal(privateImageMime('abc-123.jpg'),'image/jpeg');assert.throws(()=>privateImageMime('../photo.jpg'))});

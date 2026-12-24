import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {Product, Category, User} from '../dist-server/server/models.js';
const uri='mongodb://127.0.0.1:27017/pjpw_browser_qa_artwork_launch_20261217';
if (!/^mongodb:\/\/127\.0\.0\.1:27017\/pjpw_browser_qa_[a-z0-9_]+$/.test(uri)) throw new Error('Not an isolated QA database');
await mongoose.connect(uri);
const category=await Category.create({name:'QA Gallery',slug:'qa-gallery',active:true});
const product=await Product.create({name:'QA Botanical Print',slug:'qa-botanical-print',description:'Test fixture for isolated shopping journey.',category:'QA Gallery',images:['/wall-art-interior.png'],active:true,inventoryVerified:true,featured:true,variants:[{size:'A4',paperQuality:'Matte',finish:'Unframed',frame:'',price:199,stock:8,active:true},{size:'A3',paperQuality:'Matte',finish:'Framed',frame:'Black',price:399,stock:4,active:true}]});
const admin=await User.create({name:'QA Admin',email:'isolated-admin@example.test',passwordHash:await bcrypt.hash('qa-admin-only-password',12),role:'admin'});
console.log(JSON.stringify({category:String(category._id),product:String(product._id),admin:String(admin._id)}));
await mongoose.disconnect();




-- Each work gets its whole video, in a size for phones. Until now the short clip of its row stood in for it.
UPDATE "works" SET "video_url" = "whole"."video_url", "width" = 720, "height" = 1280, "updated_at" = CURRENT_TIMESTAMP
FROM (VALUES
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122905/portfolio/videos/spfvxbztuktdv4f91uoa.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124392/portfolio/videos/fawtpjtegyepc5zskwaj.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122906/portfolio/videos/cr26d6a6q9ehtififuah.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124416/portfolio/videos/kiohwszmc2u6x92kvhwq.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122904/portfolio/videos/znw6vda6ntywlnibxbvd.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124419/portfolio/videos/btg61qvjhqzuwxdgyy0f.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122908/portfolio/videos/s4abvogm85iel6myaw72.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124444/portfolio/videos/ptlc2kjoeh9kczxycvqq.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122916/portfolio/videos/zejnktx4up6mo5ishcdh.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124447/portfolio/videos/mwjzkgt6uv51oz8lic4f.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122912/portfolio/videos/mqqbbcq8cxssq5xblbmw.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124456/portfolio/videos/n8vrru54mzosqyxqd8ek.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122911/portfolio/videos/re74yxlgpw5zt8b6ay29.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124474/portfolio/videos/kwx3fqwnoafegaviyxek.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122913/portfolio/videos/uetfqnnayxv1zux9f3du.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124477/portfolio/videos/frr5qz5wzthhfjq2gayw.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122914/portfolio/videos/lxkmlmqaeklcrieqwqhe.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124488/portfolio/videos/rqranbgyrp3oxrzln5gn.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122910/portfolio/videos/yzlcnifidve6kqjd1454.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124488/portfolio/videos/o2wkmzjnpzwazilji5dm.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122914/portfolio/videos/nrldmsouhpqj4ufhm1cf.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124508/portfolio/videos/pchce8ca9w7ayuq6oj9r.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122914/portfolio/videos/pqrfxv7592shelfexzzp.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124644/portfolio/videos/pltd4viwjgnmaxakamnc.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122915/portfolio/videos/nduyaeaqftul203uxkf8.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124645/portfolio/videos/xxduykfxojdiveey9mry.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122909/portfolio/videos/svfohrlcah8oruvkudiu.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124770/portfolio/videos/yihwketsejn975zb8rln.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122907/portfolio/videos/zf0iumkvf3trlebpljpb.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124779/portfolio/videos/engnnfleiimbdghcarxe.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122910/portfolio/videos/cvku2pushpm0h3g7ybvn.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124790/portfolio/videos/kw3s4majft1hz9riuky6.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122907/portfolio/videos/brj9jwff4ocqfxkg9hsn.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124796/portfolio/videos/zj4atog20udxcvbzfidv.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122911/portfolio/videos/tuh0vqghdmrqdz0m93ds.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124805/portfolio/videos/mh3c5dkfutcbkd32bekk.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122907/portfolio/videos/cczlbtnsysezfnyxgbxc.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124809/portfolio/videos/ivd7m90fr4dmm6gcmlhr.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122910/portfolio/videos/awrtskvy9kkoqrcz7agq.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124811/portfolio/videos/vuhimzaiocnp5jeud098.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122917/portfolio/videos/s98co1kbji0mksgb1tno.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124865/portfolio/videos/ghyqujmxy6vlm2ri51m7.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122912/portfolio/videos/hu5vik4afb0gkrjbbsjv.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124876/portfolio/videos/byoyyzoel0cis9jjajm2.mp4'),
  ('https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798122916/portfolio/videos/mzdx2iujpwojhr0pvjxw.mp4', 'https://res.cloudinary.com/dj1pqmwnz/video/upload/v1798124887/portfolio/videos/sj1q5cutls3vdwjs8t8b.mp4')
) AS "whole" ("clip_url", "video_url")
WHERE "works"."clip_url" = "whole"."clip_url" AND "works"."video_url" = "whole"."clip_url";

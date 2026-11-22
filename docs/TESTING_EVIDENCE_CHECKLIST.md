# Postman testing evidence checklist

Use the supplied Postman collection; save real screenshots with method, URL, status and response visible. Do not submit fabricated screenshots.

1. Register valid user: 201
2. Login valid user: 200, token
3. Create valid item: 201
4. List/filter items: 200
5. Retrieve item by ID: 200
6. Update owned item: 200
7. Invalid item creation: 400
8. Unauthorized dashboard: 401
9. Admin endpoint from normal user: 403
10. Submit claim using second user on first user's item: 201
11. Owner approves claim: 200, item resolved
12. Delete owned item: 200

For tests 10–11, use two accounts and capture both sessions. Collection has 13 predefined requests; claim approval is a separate manual workflow requiring two users. Capture results after running on your machine and deployed host.

#Example scripts/run.sh
#!/bin/bash
case $1 in
    "dev")
        docker-compose up -d db
        cd backend && go run main.go & cd ../frontend && npm run dev
        ;;
    "seed")
        cd backend && go run scripts/seed.go
        ;;
esac            
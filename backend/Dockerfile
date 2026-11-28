# Production image for the Spring Boot API (used by Railway; works on any container host).
# Build:  docker build -t library-api backend
# Run:    docker run -p 8080:8080 -e DB_URL=... -e DB_USERNAME=... -e DB_PASSWORD=... \
#           -e LIBRARIAN_USERNAME=... -e LIBRARIAN_PASSWORD=... -e ASSISTANT_USERNAME=... -e ASSISTANT_PASSWORD=... library-api

FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY src/ src/
RUN ./mvnw -q -B package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 1001 app
COPY --from=build /src/target/library-0.0.1-SNAPSHOT.jar app.jar
USER app
# Size the heap from the container's memory limit instead of the host's.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]

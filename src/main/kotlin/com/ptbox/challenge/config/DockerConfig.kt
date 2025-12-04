package com.ptbox.challenge.config

import com.github.dockerjava.api.DockerClient
import com.github.dockerjava.core.DefaultDockerClientConfig
import com.github.dockerjava.core.DockerClientImpl
import com.github.dockerjava.httpclient5.ApacheDockerHttpClient
import java.time.Duration
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration

@Configuration
class DockerConfig {

    @Value("\${docker.host:npipe:////./pipe/docker_engine}") private lateinit var dockerHost: String

    @Bean
    fun dockerClient(): DockerClient {
        val config =
                DefaultDockerClientConfig.createDefaultConfigBuilder()
                        .withDockerHost(dockerHost)
                        .build()

        val httpClient =
                ApacheDockerHttpClient.Builder()
                        .dockerHost(config.dockerHost)
                        .maxConnections(100)
                        .connectionTimeout(Duration.ofSeconds(30))
                        .responseTimeout(Duration.ofMinutes(15))
                        .build()

        return DockerClientImpl.getInstance(config, httpClient)
    }
}
